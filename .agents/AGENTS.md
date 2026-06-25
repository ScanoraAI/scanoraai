## Git Workflow for Compiled Assets
- **CRITICAL RULE**: Do not use `git commit -am` to commit changes when compiled assets (e.g., Vite build output in `dist/`) have been rebuilt. `git commit -am` will automatically track deletions of the old hashes but will NOT add the new, untracked generated files.
- This results in a broken deployment where the entry point points to missing dependencies.
- **Always** use `git add dist` (or the respective output folder) before committing to ensure the newly generated untracked files are staged along with the tracked deletions.

## Scroll Restoration on Navigation
- **CRITICAL RULE**: React Router's `<ScrollRestoration />` sometimes fails to scroll to the top of the page immediately upon client-side navigation (especially when navigating from a scrolled-down state, like submitting a hero form).
- This can cause sticky headers to overlap the page content, making the top of the new page appear 'cropped' until a hard refresh.
- **Always** ensure components that load from a scrolled state manually reset the scroll using `window.scrollTo(0, 0)` in a `useEffect` hooked to `location.pathname` if visual cropping occurs.
