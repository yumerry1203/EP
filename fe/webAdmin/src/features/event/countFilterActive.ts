import type { MemberListFilterValues } from './participantFilter'
export const countFilterActive = (
  value: MemberListFilterValues,
): number => {
  let count = 0

  if (value.assignment !== 'all' && value.assignment.length > 0) count += 1
  if (value.eventRole !== null && value.eventRole !== 'all') count += 1
  if (value.gender !== null && value.gender !== 'all') count += 1
  if (value.organizationIds.length > 0) {
    count += value.organizationIds.length
  }
  if (value.officePosition) count += 1
  if (value.officeDuty) count += 1

  return count
}
