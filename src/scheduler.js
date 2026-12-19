/**
 * Weighted pose selection with one small but important rule: when a group has
 * more than one member, the pose already on screen is excluded so the pet
 * never looks frozen after a "pick another" action.
 */

export function pickPose(group, options = {}) {
  if (!Array.isArray(group) || group.length === 0) return undefined
  const weights = options.weights ?? {}
  const avoid = options.avoid
  const random = typeof options.random === 'function' ? options.random : Math.random
  let candidates = group
  if (avoid !== undefined && group.length > 1) {
    const without = group.filter((id) => id !== avoid)
    if (without.length > 0) candidates = without
  }
  const weightOf = (id) => {
    const value = Number(weights[id])
    return Number.isFinite(value) && value > 0 ? value : 1
  }
  const total = candidates.reduce((sum, id) => sum + weightOf(id), 0)
  let roll = Math.min(Math.max(Number(random()) || 0, 0), 0.999999999999)
  roll *= total
  for (const id of candidates) {
    roll -= weightOf(id)
    if (roll < 0) return id
  }
  return candidates[candidates.length - 1]
}

export function poseForGroup(manifest, groupName, options = {}) {
  const group = manifest?.groups?.[groupName]
  return pickPose(group, {
    weights: manifest?.weights?.[groupName] ?? {},
    avoid: options.avoid,
    random: options.random,
  })
}

export function groupForPhase(manifest, phase) {
  return manifest?.phases?.[phase] ?? 'idle'
}

export function interactionGroup(manifest, interaction) {
  return manifest?.interactions?.[interaction]
}
