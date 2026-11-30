"""
Synthesize a high-energy, studio-mastered 138 BPM Anime Electro-Rock BGM (stereo 44.1kHz WAV)
tailored to the Chainsaw Man Holo Showcase video!

Musical structure synced to the choreography:
  - 0.0s - 3.4s  (Intro): Filtered pulsing slap-bass + tight hi-hats + sparkling anime synth arp
  - 3.4s - 5.2s  (Tear Riser): Accelerating snare roll + rising sawtooth pitch sweep + foil crackle tension
  - 5.2s - 18.8s (Main Drop): Full punchy 4-on-the-floor / J-rock groove, sidechained supersaw chords,
                 syncopated slap-synth bassline, catchy high-energy lead melody, impact crashes & sparkle chimes!
  - 18.8s - end  (Finale + Outro): Driving climax into crisp resonant chord + cymbal tail fadeout.

Pure NumPy + stdlib wave (zero external audio dependencies).
"""
import sys
import wave
from pathlib import Path
import numpy as np

SR = 44100
BPM = 138.0
BEAT = 60.0 / BPM          # ~0.4348s
SIXTEENTH = BEAT / 4.0     # ~0.1087s


def midi_to_hz(m: float) -> float:
    return 440.0 * (2.0 ** ((m - 69.0) / 12.0))


def one_pole_lp(x: np.ndarray, cutoff_hz: float) -> np.ndarray:
    """Fast vectorized-ish smoothing via simple FFT brickwall/smooth filter (instant on 25s arrays!)."""
    n = len(x)
    freqs = np.fft.rfftfreq(n, 1.0 / SR)
    spec = np.fft.rfft(x)
    # Smooth 2nd-order butterworth-like magnitude roll-off
    resp = 1.0 / np.sqrt(1.0 + (freqs / max(20.0, cutoff_hz)) ** 4)
    return np.fft.irfft(spec * resp, n=n)


def bandpass_fft(x: np.ndarray, lo_hz: float, hi_hz: float) -> np.ndarray:
    n = len(x)
    freqs = np.fft.rfftfreq(n, 1.0 / SR)
    spec = np.fft.rfft(x)
    hp = 1.0 / np.sqrt(1.0 + (lo_hz / np.maximum(freqs, 1.0)) ** 4)
    lp = 1.0 / np.sqrt(1.0 + (freqs / hi_hz) ** 4)
    return np.fft.irfft(spec * hp * lp, n=n)


def add_stereo(buf_l, buf_r, mono, start_sec, gain=1.0, pan=0.0):
    i0 = int(round(start_sec * SR))
    if i0 >= len(buf_l) or i0 + len(mono) <= 0:
        return
    src_start = max(0, -i0)
    dst_start = max(0, i0)
    length = min(len(mono) - src_start, len(buf_l) - dst_start)
    if length <= 0:
        return
    gl = gain * np.sqrt(0.5 * (1.0 - pan))
    gr = gain * np.sqrt(0.5 * (1.0 + pan))
    seg = mono[src_start:src_start + length]
    buf_l[dst_start:dst_start + length] += seg * gl
    buf_r[dst_start:dst_start + length] += seg * gr


def synth_kick(dur=0.28):
    t = np.arange(int(dur * SR)) / SR
    freq = 44.0 + 135.0 * np.exp(-t * 36.0)
    phase = 2.0 * np.pi * np.cumsum(freq) / SR
    body = np.sin(phase) * np.exp(-t * 11.5)
    click = np.sin(2.0 * np.pi * 1600.0 * t) * np.exp(-t * 220.0) * 0.35
    return np.tanh((body + click) * 1.45)


def synth_snare(dur=0.22):
    n = int(dur * SR)
    t = np.arange(n) / SR
    noise = bandpass_fft(np.random.uniform(-1, 1, n), 900.0, 9500.0) * np.exp(-t * 18.0)
    tone = np.sin(2.0 * np.pi * (195.0 + 90.0 * np.exp(-t * 50.0)) * t) * np.exp(-t * 24.0)
    return np.tanh((noise * 0.85 + tone * 0.72) * 1.35)


def synth_hat(open_hat=False):
    dur = 0.24 if open_hat else 0.055
    n = int(dur * SR)
    t = np.arange(n) / SR
    noise = bandpass_fft(np.random.uniform(-1, 1, n), 6500.0, 15500.0)
    decay = 11.0 if open_hat else 68.0
    return noise * np.exp(-t * decay)


def synth_crash(dur=1.8):
    n = int(dur * SR)
    t = np.arange(n) / SR
    noise = bandpass_fft(np.random.uniform(-1, 1, n), 3800.0, 15000.0)
    shimmer = (
        np.sin(2.0 * np.pi * 5240.0 * t) * 0.08 +
        np.sin(2.0 * np.pi * 7830.0 * t) * 0.06
    )
    return (noise + shimmer) * np.exp(-t * 2.4) * (1.0 - np.exp(-t * 160.0))


def synth_bass_note(midi, dur, slap=False):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f0 = midi_to_hz(midi)
    # Rich saw + square + sub octave blend for crunchy anime slap-synth bass!
    p1 = (f0 * t) % 1.0
    p2 = (f0 * 1.003 * t) % 1.0
    saw = (2.0 * p1 - 1.0) * 0.55 + (2.0 * p2 - 1.0) * 0.35
    sub = np.sin(2.0 * np.pi * f0 * t) * 0.65
    raw = saw + sub
    if slap:
        # Bright metallic slap attack harmonic
        raw += np.sin(2.0 * np.pi * f0 * 4.0 * t) * np.exp(-t * 38.0) * 0.55
    filtered = one_pole_lp(raw, 2200.0 if slap else 1050.0)
    env = (1.0 - np.exp(-t * 260.0)) * np.exp(-t * (6.2 if slap else 4.2))
    env *= np.minimum(1.0, (dur - t) / 0.012)
    return np.tanh(filtered * 1.4) * env


def synth_lead_note(midi, dur, bright=1.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    f0 = midi_to_hz(midi)
    vib = 1.0 + 0.0045 * np.sin(2.0 * np.pi * 6.2 * t) * np.minimum(1.0, t / 0.14)
    ph1 = np.cumsum(f0 * vib) / SR
    ph2 = np.cumsum(f0 * 1.006 * vib) / SR
    ph3 = np.cumsum(f0 * 0.994 * vib) / SR
    # Crunchy anime supersaw + pulse lead
    sig = ((2.0 * (ph1 % 1.0) - 1.0) + (2.0 * (ph2 % 1.0) - 1.0) * 0.7 + (2.0 * (ph3 % 1.0) - 1.0) * 0.7) / 2.2
    sig += np.where((ph1 % 1.0) < 0.32, 0.35, -0.35)
    sig = one_pole_lp(sig, 3600.0 * bright)
    env = (1.0 - np.exp(-t * 140.0)) * np.exp(-t * 2.4)
    env *= np.minimum(1.0, np.maximum(0.0, (dur - t) / 0.018))
    return np.tanh(sig * 1.25) * env


def synth_pad_chord(midis, dur, cutoff=2800.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    acc_l = np.zeros(n)
    acc_r = np.zeros(n)
    for idx, m in enumerate(midis):
        f0 = midi_to_hz(m)
        for det, pan in [(-0.007, -0.65), (0.0, 0.0), (0.007, 0.65)]:
            ph = (f0 * (1.0 + det) * t + idx * 0.17) % 1.0
            s = 2.0 * ph - 1.0
            acc_l += s * (0.5 - pan * 0.35)
            acc_r += s * (0.5 + pan * 0.35)
    acc_l = one_pole_lp(acc_l / len(midis), cutoff)
    acc_r = one_pole_lp(acc_r / len(midis), cutoff)
    env = (1.0 - np.exp(-t * 32.0)) * np.minimum(1.0, np.maximum(0.0, (dur - t) / 0.06))
    return acc_l * env, acc_r * env


def synth_sparkle_chime(midi, dur=0.7):
    t = np.arange(int(dur * SR)) / SR
    f = midi_to_hz(midi)
    s = (
        np.sin(2.0 * np.pi * f * t) * np.exp(-t * 4.5) +
        np.sin(2.0 * np.pi * f * 2.0 * t) * np.exp(-t * 9.0) * 0.32 +
        np.sin(2.0 * np.pi * f * 3.98 * t) * np.exp(-t * 16.0) * 0.14
    )
    return s * (1.0 - np.exp(-t * 400.0))


def synth_riser(dur=1.75):
    n = int(dur * SR)
    t = np.arange(n) / SR
    u = t / dur
    freq = 160.0 * (2.0 ** (u * 3.8))
    ph = 2.0 * np.pi * np.cumsum(freq) / SR
    saw = np.sin(ph) + 0.4 * np.sin(2.0 * ph) + 0.25 * np.sin(3.0 * ph)
    noise = bandpass_fft(np.random.uniform(-1, 1, n), 1800.0, 11000.0) * (u ** 1.8) * 0.65
    return (saw * (u ** 1.5) * 0.35 + noise) * np.minimum(1.0, (dur - t) / 0.02)


def generate_bgm(duration_sec: float, out_wav: Path, drop_sec: float | None = None):
    np.random.seed(42)
    n_total = int(np.ceil(duration_sec * SR))
    L = np.zeros(n_total, dtype=np.float64)
    R = np.zeros(n_total, dtype=np.float64)
    # Separate music bus so kick can cleanly sidechain-duck chords/bass!
    ML = np.zeros(n_total, dtype=np.float64)
    MR = np.zeros(n_total, dtype=np.float64)

    kick = synth_kick()
    snare = synth_snare()
    hat_c = synth_hat(False)
    hat_o = synth_hat(True)
    crash = synth_crash()

    # Align the bar grid cleanly to the exact measured Cross-Slash breakaway drop_sec!
    bar_len = 4.0 * BEAT
    drop_bar = max(2, int(round((drop_sec if drop_sec else 5.22) / bar_len)))
    time_offset = (drop_sec - drop_bar * bar_len) if drop_sec else 0.0
    drop_time = drop_bar * bar_len + time_offset

    # Chord progression in F# minor (high-energy J-rock anime vibe: Dmaj7 -> E6 -> F#m7 -> C#m7/E)
    chords = [
        [62, 66, 69, 73],  # Dmaj7
        [64, 68, 71, 76],  # E
        [66, 69, 73, 76],  # F#m7
        [61, 64, 68, 73],  # C#m7
    ]
    bass_roots = [38, 40, 42, 37]  # D2, E2, F#2, C#2

    total_bars = int(np.ceil((duration_sec - time_offset) / bar_len)) + 1
    kick_times = []

    for bar in range(-1, total_bars):
        bar_t = bar * bar_len + time_offset
        if bar_t + bar_len <= 0 or bar_t >= duration_sec - 0.5:
            continue

        c_idx = (bar - drop_bar) % 4 if bar >= drop_bar else bar % 4
        chord = chords[c_idx]
        root = bass_roots[c_idx]

        is_intro = bar < drop_bar - 1
        is_riser = bar == drop_bar - 1
        is_drop = bar >= drop_bar

        # 1. Drums
        if is_intro:
            for b in [0, 2]:
                kt = bar_t + b * BEAT
                add_stereo(L, R, kick, kt, gain=0.65)
                kick_times.append(kt)
            for s in range(16):
                add_stereo(L, R, hat_c, bar_t + s * SIXTEENTH, gain=0.14 if s % 2 == 0 else 0.08, pan=0.18 if s % 2 else -0.18)
        elif is_riser:
            # Accelerating snare roll + rising pitch sweep leading straight into the Cross-Slash drop!
            add_stereo(L, R, synth_riser(4.0 * BEAT), bar_t, gain=0.52)
            for k in range(8):
                add_stereo(L, R, snare, bar_t + k * (BEAT * 0.5), gain=0.22 + k * 0.045)
            for k in range(8):
                add_stereo(L, R, snare, bar_t + 2.0 * BEAT + k * SIXTEENTH, gain=0.40 + k * 0.04)
            # Subtle metallic foil crackle burst right along the tear
            add_stereo(L, R, synth_crash(0.9), bar_t + 3.5 * BEAT, gain=0.18)
        elif is_drop:
            # Punchy driving J-rock / electro-pop beat!
            for b_off in [0.0, 1.0, 2.0, 2.75, 3.0]:
                kt = bar_t + b_off * BEAT
                if kt < duration_sec - 0.4:
                    add_stereo(L, R, kick, kt, gain=0.92 if b_off != 2.75 else 0.70)
                    kick_times.append(kt)
            for s_off in [1.0, 3.0]:
                st = bar_t + s_off * BEAT
                if st < duration_sec - 0.4:
                    add_stereo(L, R, snare, st, gain=0.78)
            for s in range(16):
                ht = bar_t + s * SIXTEENTH
                if ht >= duration_sec - 0.4:
                    break
                if s in (2, 6, 10, 14):
                    add_stereo(L, R, hat_o, ht, gain=0.22, pan=0.24)
                else:
                    add_stereo(L, R, hat_c, ht, gain=0.18 if s % 4 == 0 else 0.11, pan=-0.20)
            if bar in (drop_bar, drop_bar + 4, drop_bar + 8, drop_bar + 12):
                add_stereo(L, R, crash, bar_t, gain=0.42, pan=-0.12)
                add_stereo(L, R, crash, bar_t, gain=0.38, pan=0.16)

        # 2. Funky Syncopated Slap-Synth Bassline
        if not is_riser:
            pattern = [
                (0, 0, False), (2, 12, True), (3, 0, False),
                (6, 0, False), (7, 12, True),
                (8, 0, False), (10, 12, True), (11, 7, False),
                (12, 0, False), (14, 12, True), (15, 10, True),
            ]
            for step, semi, slap in pattern:
                nt = bar_t + step * SIXTEENTH
                if nt >= duration_sec - 0.5:
                    break
                if is_intro and step % 2 == 1:
                    continue
                b_note = synth_bass_note(root + semi, SIXTEENTH * (1.7 if not slap else 1.15), slap=slap)
                add_stereo(ML, MR, b_note, nt, gain=0.46 if is_drop else 0.30)

        # 3. Supersaw Chords (sidechain-pumped to kick!)
        if is_drop:
            cl, cr = synth_pad_chord(chord, 4.0 * BEAT, cutoff=3200.0)
            i0 = int(round(bar_t * SR))
            length = min(len(cl), n_total - i0)
            if length > 0:
                ML[i0:i0 + length] += cl[:length] * 0.24
                MR[i0:i0 + length] += cr[:length] * 0.24
        elif is_intro:
            # Sparkling 16th-note anime synth arpeggio in intro
            for s in range(16):
                nt = bar_t + s * SIXTEENTH
                m = chord[s % len(chord)] + (12 if s >= 8 else 0)
                add_stereo(ML, MR, synth_sparkle_chime(m, 0.28), nt, gain=0.14, pan=np.sin(s * 0.9) * 0.55)

        # 4. Catchy High-Energy Anime Lead Riff in the Drop!
        if is_drop:
            riffs = [
                # Bar A (Dmaj7): energetic climbing hook
                [(0, 78, 2), (2, 81, 2), (4, 80, 2), (6, 78, 2), (8, 76, 3), (11, 78, 2), (13, 81, 3)],
                # Bar B (E): soaring response
                [(0, 80, 2), (2, 83, 2), (4, 81, 2), (6, 80, 2), (8, 78, 2), (10, 76, 2), (12, 80, 4)],
                # Bar C (F#m7): punchy syncopated peak
                [(0, 81, 2), (2, 85, 2), (4, 83, 2), (6, 81, 2), (8, 78, 3), (11, 81, 2), (13, 83, 3)],
                # Bar D (C#m7): cascading turnaround + sparkle flourish
                [(0, 85, 2), (2, 83, 2), (4, 81, 2), (6, 80, 2), (8, 78, 2), (10, 76, 2), (12, 73, 4)],
            ]
            for step, midi, dur_steps in riffs[c_idx]:
                nt = bar_t + step * SIXTEENTH
                if nt >= duration_sec - 0.8:
                    break
                ln = synth_lead_note(midi, dur_steps * SIXTEENTH * 0.95)
                add_stereo(ML, MR, ln, nt, gain=0.28, pan=-0.16)
                # Subtle stereo ping-pong echo (+3 sixteenths)
                add_stereo(ML, MR, ln, nt + 3 * SIXTEENTH, gain=0.10, pan=0.48)

    # Synced Showcase Impact Accents:
    # 1) Cross-Slash Pack Breakaway sparkle burst right on drop_time!
    for i, m in enumerate([78, 81, 85, 90, 93]):
        add_stereo(L, R, synth_sparkle_chime(m, 0.9), drop_time + i * 0.035, gain=0.14, pan=(i - 2) * 0.3)
    # 2) Hero UR/SP card finale shimmer (~1.6s after breakaway)!
    for i, m in enumerate([81, 85, 88, 93]):
        add_stereo(L, R, synth_sparkle_chime(m, 1.0), drop_time + 1.55 + i * 0.045, gain=0.15, pan=(i - 1.5) * 0.35)

    # Apply smooth sidechain ducking on the music bus driven by kicks!
    duck = np.ones(n_total, dtype=np.float64)
    duck_len = int(0.18 * SR)
    duck_curve = 1.0 - 0.58 * np.exp(-np.arange(duck_len) / (0.045 * SR))
    for kt in kick_times:
        i0 = int(round(kt * SR))
        ln = min(duck_len, n_total - i0)
        if ln > 0:
            duck[i0:i0 + ln] = np.minimum(duck[i0:i0 + ln], duck_curve[:ln])

    L += ML * duck
    R += MR * duck

    # Smooth fade-in (0.06s) and cinematic outro fade-out (1.4s)
    fade_in = int(0.06 * SR)
    fade_out = int(1.4 * SR)
    L[:fade_in] *= np.linspace(0, 1, fade_in)
    R[:fade_in] *= np.linspace(0, 1, fade_in)
    L[-fade_out:] *= np.linspace(1, 0, fade_out) ** 1.6
    R[-fade_out:] *= np.linspace(1, 0, fade_out) ** 1.6

    # Soft mastering limiter (punchy, clean, zero harsh clipping)
    peak = max(np.max(np.abs(L)), np.max(np.abs(R)), 1e-6)
    drive = 1.35 / peak
    L = np.tanh(L * drive) * 0.92
    R = np.tanh(R * drive) * 0.92

    interleaved = np.empty((n_total * 2,), dtype=np.int16)
    interleaved[0::2] = np.clip(L * 32767.0, -32768, 32767).astype(np.int16)
    interleaved[1::2] = np.clip(R * 32767.0, -32768, 32767).astype(np.int16)

    with wave.open(str(out_wav), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(interleaved.tobytes())

    print(f"Synthesized 138 BPM BGM ({duration_sec:.2f}s) -> {out_wav}")


if __name__ == "__main__":
    dur = float(sys.argv[1]) if len(sys.argv) > 1 else 25.0
    out = Path(sys.argv[2]) if len(sys.argv) > 2 else Path("showcase_bgm.wav")
    drop = float(sys.argv[3]) if len(sys.argv) > 3 else None
    generate_bgm(dur, out, drop)
