export const photoPoses = ['soft', 'smile', 'silly'] as const;
export const photoAccessories = ['none', 'ears', 'glasses', 'bow'] as const;
export const photoBackdrops = ['peach', 'lavender', 'mint'] as const;

export interface PhotoStyle {
  poses: [typeof photoPoses[number], typeof photoPoses[number], typeof photoPoses[number]];
  player: typeof photoAccessories[number];
  partner: typeof photoAccessories[number];
  backdrop: typeof photoBackdrops[number];
}

export const defaultPhotoStyle: PhotoStyle = {
  poses: ['soft', 'smile', 'silly'], player: 'none', partner: 'none', backdrop: 'peach',
};

export function validatePhotoStyle(value: unknown): PhotoStyle | undefined {
  if (!value || typeof value !== 'object') return;
  const { poses, player, partner, backdrop } = value as Partial<PhotoStyle>;
  if (!Array.isArray(poses) || poses.length !== 3 || !poses.every((pose) => photoPoses.includes(pose))) return;
  if (!player || !partner || !backdrop || !photoAccessories.includes(player) ||
      !photoAccessories.includes(partner) || !photoBackdrops.includes(backdrop)) return;
  return { poses: [...poses], player, partner, backdrop };
}
