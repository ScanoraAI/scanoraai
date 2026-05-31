/**
 * Scroll to a section by id, accounting for the sticky header height.
 * Falls back to hash navigation if the element isn't in the DOM yet.
 */
export function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (el) {
    const headerHeight = document.querySelector('header')?.getBoundingClientRect().height ?? 80;
    const top = el.getBoundingClientRect().top + window.scrollY - headerHeight - 16;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  } else {
    window.location.href = `/#${id}`;
  }
}
