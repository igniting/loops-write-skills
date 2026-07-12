import Post, { SECTIONS, slugify } from "./Post.jsx";

function TableOfContents() {
  return (
    <nav className="toc" aria-label="Table of contents">
      <div className="toc-label">On this page</div>
      <ol>
        {SECTIONS.map((title) => (
          <li key={title}>
            <a href={`#${slugify(title)}`}>{title}</a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export default function App() {
  return (
    <div className="page">
      <header className="site-header">
        <a href="." className="home-link">
          The Loop Writes the Skill
        </a>
        <h1>The Loop Writes the Skill</h1>
        <p className="dek">
          Loops and skills are the two agent primitives that matter right
          now. Most explanations treat them as separate features. They're
          not — one produces the other. An interactive demo built on the
          June 2026 npm worm, and a real Claude Code run that complicates
          the demo's own story.
        </p>
        <p className="byline">Anshu · July 2026</p>
      </header>

      <main>
        <Post />
      </main>

      <footer className="site-footer">
        <p>
          © 2026 Anshu ·{" "}
          <a
            href="https://github.com/igniting/loops-write-skills"
            target="_blank"
            rel="noopener noreferrer"
          >
            source on GitHub
          </a>
        </p>
      </footer>

      <TableOfContents />
    </div>
  );
}
