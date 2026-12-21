import { describe, expect, it } from 'vitest';
import {
  POSE_IDX,
  analyzePoseFrame,
  computeAngle,
  getFormModeForExercise,
  type PoseLandmark,
} from '../lib/poseAnalysis';

function blankLandmarks(): PoseLandmark[] {
  return Array.from({ length: 33 }, () => ({
    x: 0.5,
    y: 0.5,
    visibility: 0.1,
  }));
}

describe('On-device pose analysis engine', () => {
  it('computes 90° and 180° joint angles accurately', () => {
    expect(
      computeAngle({ x: 0, y: 1 }, { x: 0, y: 0 }, { x: 1, y: 0 }),
    ).toBeCloseTo(90, 1);
    expect(
      computeAngle({ x: 0, y: 0 }, { x: 0.5, y: 0 }, { x: 1, y: 0 }),
    ).toBeCloseTo(180, 1);
  });

  it('maps curated exercises to the right form mode', () => {
    expect(getFormModeForExercise('bodyweight-squats')).toBe('squat');
    expect(getFormModeForExercise('incline-pushups')).toBe('pushup');
    expect(getFormModeForExercise('reverse-lunges')).toBe('lunge');
    expect(getFormModeForExercise('forearm-plank')).toBe('plank');
    expect(getFormModeForExercise('easy-wall-angels')).toBe('upper-mobility');
  });

  it('counts a squat rep across down -> standing transitions', () => {
    const down = blankLandmarks();
    down[POSE_IDX.leftShoulder] = { x: 0.5, y: 0.2, visibility: 0.9 };
    down[POSE_IDX.leftHip] = { x: 0.45, y: 0.52, visibility: 0.9 };
    down[POSE_IDX.leftKnee] = { x: 0.65, y: 0.62, visibility: 0.9 };
    down[POSE_IDX.leftAnkle] = { x: 0.5, y: 0.85, visibility: 0.9 };

    const step1 = analyzePoseFrame('squat', down, { phase: 'up', reps: 0 });
    expect(step1.nextState.phase).toBe('down');
    expect(step1.feedback.reps).toBe(0);

    const standing = blankLandmarks();
    standing[POSE_IDX.leftShoulder] = { x: 0.5, y: 0.2, visibility: 0.9 };
    standing[POSE_IDX.leftHip] = { x: 0.5, y: 0.48, visibility: 0.9 };
    standing[POSE_IDX.leftKnee] = { x: 0.5, y: 0.7, visibility: 0.9 };
    standing[POSE_IDX.leftAnkle] = { x: 0.5, y: 0.92, visibility: 0.9 };

    const step2 = analyzePoseFrame('squat', standing, step1.nextState);
    expect(step2.feedback.repCompleted).toBe(true);
    expect(step2.feedback.reps).toBe(1);
    expect(step2.feedback.quality).toBe('good');
  });

  it('gives gentle hips-high plank adjustment cue', () => {
    const lm = blankLandmarks();
    lm[POSE_IDX.leftShoulder] = { x: 0.2, y: 0.65, visibility: 0.9 };
    lm[POSE_IDX.leftHip] = { x: 0.5, y: 0.42, visibility: 0.9 };
    lm[POSE_IDX.leftAnkle] = { x: 0.8, y: 0.65, visibility: 0.9 };

    const res = analyzePoseFrame('plank', lm, { phase: 'hold', reps: 0 });
    expect(res.feedback.quality).toBe('adjust');
    expect(res.feedback.cue.toLowerCase()).toContain('lower hips');
  });

  it('returns framing guidance when landmarks are missing/low visibility', () => {
    const res = analyzePoseFrame('squat', blankLandmarks(), {
      phase: 'up',
      reps: 0,
    });
    expect(res.feedback.quality).toBe('framing');
  });
});
