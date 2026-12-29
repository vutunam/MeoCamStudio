"""Lightweight CPU-only Python unit & integration tests (P0.4, P0.5, P1.4, P1.5, P2.1, P2.2, P2.3).
Does NOT launch Playwright/Chromium, WebGL, VieNeu-TTS, real Whisper, or FFmpeg encoding."""
import json, os, shutil, stat, sys, tempfile
import numpy as np
from scipy.io import wavfile

O = os.path.dirname(os.path.abspath(__file__))
GOC = os.path.dirname(O)
sys.path.insert(0, O)
sys.path.insert(0, os.path.join(GOC, 'ke_chuyen'))

import dung_phim as D
import lam_phim as LP

passed = []


def check(name, fn):
    fn()
    passed.append(name)


def test_p04_alignment_routing():
    sr = D.SR
    t = np.arange(int(sr * 1.5)) / sr
    wav = (np.sin(2 * np.pi * 200 * t) * 0.2).astype(np.float32)
    loi = [{'hien': 'Xin chào mọi người'}]

    class FakeWord:
        def __init__(self, word, start, end, prob=0.92):
            self.word, self.start, self.end, self.probability = word, start, end, prob

    class FakeSeg:
        def __init__(self, words):
            self.words = words

    class FakeWhisperProvider:
        _is_test_double = True
        def transcribe(self, audio, language='vi', beam_size=2, word_timestamps=True):
            return [FakeSeg([
                FakeWord('Xin', 0.05, 0.30),
                FakeWord('chào', 0.30, 0.60),
                FakeWord('mọi', 0.60, 0.95),
                FakeWord('người', 0.95, 1.35),
            ])], None

    res_ok = D.can_chinh_danh_sach([wav], loi, sr=sr, provider=FakeWhisperProvider(), provider_name='fake_whisper')
    assert len(res_ok) == 1
    assert res_ok[0]['source'] == 'faster_whisper_word'
    assert res_ok[0]['provider_available'] is True
    assert res_ok[0]['low_confidence'] is False
    assert [w['w'] for w in res_ok[0]['words']] == ['Xin', 'chào', 'mọi', 'người']
    assert res_ok[0]['words'][0]['start'] == 0.05 and res_ok[0]['words'][-1]['end'] == 1.35

    # Missing/disabled provider explicitly marks speech_envelope_fallback
    res_fb = D.can_chinh_danh_sach([wav], loi, sr=sr, provider=None, provider_name='none')
    assert res_fb[0]['source'] == 'speech_envelope_fallback'
    assert res_fb[0]['provider_available'] is False
    assert res_fb[0]['low_confidence'] is True
    assert res_fb[0]['fallback_reason'] == 'disabled_or_fake_tts'

    # Non-monotonic timestamps from broken provider trigger fallback with explicit failure reason
    class BadTimestampProvider:
        _is_test_double = True
        def transcribe(self, audio, **kw):
            return [FakeSeg([FakeWord('Xin', 0.8, 0.3)])], None

    res_bad = D.can_chinh_danh_sach([wav], loi, sr=sr, provider=BadTimestampProvider(), provider_name='bad_provider', allow_fallback=True)
    assert res_bad[0]['source'] == 'speech_envelope_fallback'
    assert 'Non-monotonic' in (res_bad[0]['fallback_reason'] or '')


def test_p05_release_gate():
    with tempfile.TemporaryDirectory() as tmp:
        gh_log = os.path.join(tmp, 'gh_calls.log')
        gh_bin = os.path.join(tmp, 'gh.bat' if os.name == 'nt' else 'gh')
        if os.name == 'nt':
            with open(gh_bin, 'w', encoding='utf-8') as f:
                f.write(f'@echo off\necho %* >> "{gh_log}"\nexit /b 0\n')
        else:
            with open(gh_bin, 'w', encoding='utf-8') as f:
                f.write(f'#!/usr/bin/env bash\necho "$@" >> "{gh_log}"\nexit 0\n')
            os.chmod(gh_bin, os.stat(gh_bin).st_mode | stat.S_IEXEC)

        def assert_blocked(out_dir, label):
            try:
                LP.kiem_tra_phat_hanh(out_dir, 'test_ep', 'abc1234', gh_bin=gh_bin)
                raise AssertionError(f'Expected RELEASE_BLOCKED for {label}')
            except RuntimeError as e:
                assert 'RELEASE_BLOCKED' in str(e), f'{label}: {e}'
            assert not os.path.exists(gh_log), f'gh must NOT be called on {label}'

        # 1. Missing qc_report.json
        d1 = os.path.join(tmp, 'd1'); os.makedirs(d1)
        assert_blocked(d1, 'missing_qc')

        # 2. Malformed JSON
        d2 = os.path.join(tmp, 'd2'); os.makedirs(d2)
        open(os.path.join(d2, 'qc_report.json'), 'w').write('{bad json')
        open(os.path.join(d2, 'info.json'), 'w').write('{"ok": true}')
        assert_blocked(d2, 'malformed_json')

        # 3. ok: false
        d3 = os.path.join(tmp, 'd3'); os.makedirs(d3)
        json.dump({'ok': False, 'blockers': [], 'errors': []}, open(os.path.join(d3, 'qc_report.json'), 'w'))
        json.dump({'ok': True, 'file': 'ep.mp4'}, open(os.path.join(d3, 'info.json'), 'w'))
        open(os.path.join(d3, 'ep.mp4'), 'wb').write(b'fake_mp4')
        assert_blocked(d3, 'qc_ok_false')

        # 4. Inconsistent ok: true with non-empty errors
        d4 = os.path.join(tmp, 'd4'); os.makedirs(d4)
        json.dump({'ok': True, 'blockers': [], 'errors': [{'code': 'DRIFT'}], 'output_path': 'ep.mp4'}, open(os.path.join(d4, 'qc_report.json'), 'w'))
        json.dump({'ok': True, 'file': 'ep.mp4'}, open(os.path.join(d4, 'info.json'), 'w'))
        open(os.path.join(d4, 'ep.mp4'), 'wb').write(b'fake_mp4')
        assert_blocked(d4, 'inconsistent_ok_with_errors')

        # 5. Missing MP4
        d5 = os.path.join(tmp, 'd5'); os.makedirs(d5)
        json.dump({'ok': True, 'blockers': [], 'errors': [], 'output_path': 'ep.mp4'}, open(os.path.join(d5, 'qc_report.json'), 'w'))
        json.dump({'ok': True, 'file': 'ep.mp4'}, open(os.path.join(d5, 'info.json'), 'w'))
        assert_blocked(d5, 'missing_mp4')

        # 6. Valid QC + MP4 invokes gh delete + create
        d6 = os.path.join(tmp, 'd6'); os.makedirs(d6)
        json.dump({'ok': True, 'blockers': [], 'errors': [], 'output_path': 'ep.mp4'}, open(os.path.join(d6, 'qc_report.json'), 'w'))
        json.dump({'ok': True, 'file': 'ep.mp4'}, open(os.path.join(d6, 'info.json'), 'w'))
        open(os.path.join(d6, 'ep.mp4'), 'wb').write(b'valid_mp4_bytes')
        res = LP.kiem_tra_phat_hanh(d6, 'test_ep', 'abc1234', gh_bin=gh_bin)
        assert res['ok'] is True
        calls = open(gh_log, encoding='utf-8').read()
        assert 'release delete am-test_ep' in calls and 'release create am-test_ep' in calls


def test_p14_p15_audio_qc():
    with tempfile.TemporaryDirectory() as tmp:
        sr = 44100
        t = np.arange(int(sr * 2.0)) / sr
        good = (np.sin(2 * np.pi * 220 * t) * 0.25 * 32767).astype(np.int16)
        p_good = os.path.join(tmp, 'good.wav')
        wavfile.write(p_good, sr, good)

        qc_ok = D.kiem_tra_am_thanh(p_good, expected_duration=2.0, stage='pre_loudnorm_mix', missing_speech=[])
        assert qc_ok['ok'] is True
        assert qc_ok['inspected_stage'] == 'pre_loudnorm_mix'
        assert qc_ok['inspected_artifact'] == 'good.wav'

        # Required missing speech causes BLOCKER failure
        qc_miss = D.kiem_tra_am_thanh(p_good, expected_duration=2.0, stage='pre_loudnorm_mix',
                                      missing_speech=[{'speaker': 'Hùng IT', 'text': 'Câu bắt buộc'}])
        assert qc_miss['ok'] is False
        assert any(i['code'] == 'MISSING_REQUIRED_SPEECH' and i['severity'] == 'BLOCKER' for i in qc_miss['issues'])

        # Optional missing speech only emits WARNING
        qc_opt = D.kiem_tra_am_thanh(p_good, expected_duration=2.0, stage='pre_loudnorm_mix',
                                     missing_speech=[{'speaker': 'Hùng IT', 'text': 'Câu phụ', 'optional': True}])
        assert qc_opt['ok'] is True
        assert any(i['code'] == 'MISSING_OPTIONAL_SPEECH' and i['severity'] == 'WARNING' for i in qc_opt['issues'])

        # Silent audio & duration drift fail QC
        p_sil = os.path.join(tmp, 'silent.wav')
        wavfile.write(p_sil, sr, np.zeros(int(sr * 1.0), dtype=np.int16))
        qc_sil = D.kiem_tra_am_thanh(p_sil, expected_duration=3.0, stage='final_mix')
        assert qc_sil['ok'] is False
        codes = {i['code'] for i in qc_sil['issues']}
        assert 'AUDIO_SILENT' in codes and 'AUDIO_DURATION_DRIFT' in codes


def test_p2_workflow_and_profiles():
    yml = open(os.path.join(GOC, '.github', 'workflows', 'anime.yml'), encoding='utf-8').read()
    assert 'max-parallel: ${{ fromJSON(inputs.max_parallel' in yml, 'max_parallel input must be wired into hinh strategy'
    assert 'if: ${{ needs.giong.result == \'success\' && needs.hinh.result == \'success\' && steps.ghep_step.outcome == \'success\' }}' in yml
    assert '--phat-hanh' in yml

    profs = LP.tai_profiles()['profiles']
    for name in ('preview', 'production', 'ultra'):
        cfg = LP.lay_cau_hinh({'quality_profile': name})
        assert cfg['aspect_ratio'] == '9:16'
        assert cfg['width'] == 1080 and cfg['height'] == 1920
        assert cfg['fps'] == profs[name]['fps']


if __name__ == '__main__':
    check('P0.4: Alignment provider routing & explicit fallback', test_p04_alignment_routing)
    check('P0.5: Fail-safe GitHub Release gate (no gh delete/create on failure)', test_p05_release_gate)
    check('P1.4 & P1.5: Audio QC stage metadata, missing required speech & silent/drift checks', test_p14_p15_audio_qc)
    check('P2.1 & P2.2: Workflow max_parallel wiring, fail-safe condition & render profiles', test_p2_workflow_and_profiles)
    print(f'PASS ({len(passed)}/{len(passed)}):')
    for p in passed:
        print(f'- {p}')
