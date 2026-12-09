// Only display dependency declarations whose grammar cannot embed a URL or file path.
export function visibleSpec(spec: string): string | undefined {
  if (spec.length > 256) return undefined
  if (/^(?:(?:catalog|workspace):)?[a-z0-9.*+~^<>=|_ \t-]*$/i.test(spec)) return spec
  if (/^npm:(?:@[a-z0-9._-]+\/)?[a-z0-9._-]+(?:@[a-z0-9.*+~^<>=|_ -]+)?$/i.test(spec)) return spec
  return undefined
}
