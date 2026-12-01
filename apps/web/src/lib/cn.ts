/**
 * Class-name joiner (no CSS-in-JS per AGENTS.md §4; keeps Tailwind classes
 * readable without adding a dependency).
 */
export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}
