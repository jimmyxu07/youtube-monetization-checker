// The site's own visual recipe, written by the design stage and owned by the
// site's engineer from then on. PageRenderer links it in every page's <head>.
// The page's geometry is the platform's layout kit (app/frame.css); the site's
// look is this recipe and the styles its engineer writes. Rules that fetch,
// execute or cover the page are not allowed in it.
export const recipeStyles: string = ":root{--background:#f4f1ea;--surface:#fffdf8;--text:#1c1915;--accent:#8a4b12;--secondary:#3d4f46;--on-accent:#fffaf3;--line:#d9d0c3;--radius:10px;--heading-font:\"Newsreader\",Georgia,serif;--font:\"Source Sans 3\",\"Segoe UI\",sans-serif;}html,body{background:var(--background);color:var(--text);font-family:var(--font);}h1,h2,h3{font-family:var(--heading-font);font-weight:600;letter-spacing:0;}a:focus-visible,button:focus-visible,input:focus-visible{outline:3px solid var(--accent);outline-offset:2px;}";
