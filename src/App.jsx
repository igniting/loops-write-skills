import Post from "./Post.jsx";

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
    </div>
  );
}
