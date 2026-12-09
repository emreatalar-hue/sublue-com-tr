export const calls = [];
export function revalidatePath(p, t) { calls.push([p, t]); }
