import WormSweepDemo from "./WormSweepDemo.jsx";

// Blog prose lives here as plain strings (source: content/blog.md) so future
// edits stay a copyedit, not a JSX archaeology dig. Inline markdown
// (**bold**, *italic*, `code`) is parsed by renderInline below.

function slugify(text) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function renderInline(text) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return parts.map((part, i) => {
    if (!part) return null;
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return <code key={i}>{part.slice(1, -1)}</code>;
    }
    if (part.startsWith("*") && part.endsWith("*")) {
      return <em key={i}>{part.slice(1, -1)}</em>;
    }
    return part;
  });
}

function P({ children, italic }) {
  return <p className={italic ? "italic" : undefined}>{renderInline(children)}</p>;
}

function H2({ children }) {
  const id = slugify(children);
  return (
    <h2 id={id}>
      <a href={`#${id}`} className="anchor">
        {children}
      </a>
    </h2>
  );
}

export default function Post() {
  return (
    <article className="post">
      <P>
        On June 17, 2026, attackers took over a maintainer account and
        republished more than 140 packages in the Mastra AI framework's npm
        scope in roughly nineteen minutes. Each one pulled in a typosquatted
        dependency that harvested credentials and phoned home. Microsoft
        later attributed the operation to Sapphire Sleet, a North Korean
        state actor. It was the third wave in three weeks: 32 Red Hat
        packages on June 1, then 57 more via a weaponized `binding.gyp` — a
        file most security tooling never inspects — a few days later.
      </P>
      <P>
        If you run JavaScript in production, you ran the same fire drill I
        did. Grep the lockfiles. Check the install hooks. Rotate everything.
        Wonder what you missed.
      </P>
      <P>
        That fire drill is the perfect lens for understanding the two
        primitives that have reshaped how coding agents work in the last few
        months: **loops** and **skills**. Not because security is special,
        but because the sweep has every property that separates agent work
        from chatbot work: it's recurring, it has a precise definition of
        done, and it's trivially easy to *claim* you're done when you're
        not.
      </P>

      <H2>Two primitives, two different questions</H2>
      <P>
        **A loop** is a persistence primitive. Claude Code shipped `/loop` in
        March 2026 — run the agent on a timer or self-paced, checking a stop
        condition between iterations. `/goal` followed in May, with a twist
        that matters: a *separate* small model reads the transcript and
        independently decides whether the goal is met. The agent doesn't
        grade its own homework. `/schedule` moves the whole thing to the
        cloud as a routine — triggered by an event or a clock, no human in
        the room. Codex shipped its equivalent around the same time. The
        design surface people now call "loop engineering" is really three
        decisions: what triggers each iteration, what condition terminates
        it, and *who* is trusted to check that condition.
      </P>
      <P>
        **A skill** is a knowledge primitive. Mechanically it's a folder
        with a `SKILL.md` — procedures, gotchas, forbidden shortcuts, and
        crucially, *how to verify the result* — loaded into context only
        when the task matches. It executes nothing. It's the difference
        between an agent rediscovering, at token cost, how to audit a
        lockfile versus reading the team's playbook first.
      </P>
      <P>
        So the loop answers *"keep going until provably done"* and the skill
        answers *"here's how to do it right, and what done is allowed to
        mean."* A loop without a skill wanders expensively. A skill without a
        loop gets exactly one unverified draft. That much is the standard
        explanation, and it's true. But it misses the interesting part.
      </P>

      <H2>The demo</H2>
      <P>
        Below is a simulation of an agent sweeping an org's three
        repositories after the June waves. The ground truth is five
        indicators of compromise, modeled on the real incidents and ordered
        by how hard they are to find:
      </P>
      <ol>
        <li>
          {renderInline(
            "A poisoned `@mastra/core` release sitting right in `package.json` — headline-greppable."
          )}
        </li>
        <li>{renderInline("`easy-day-js` hiding transitively in the lockfile.")}</li>
        <li>
          {renderInline(
            "A weaponized `binding.gyp` in a native dependency — invisible unless you hunt the *technique*, not the name."
          )}
        </li>
        <li>
          {renderInline("A rogue GitHub Actions workflow quietly exfiltrating CI secrets.")}
        </li>
        <li>
          {renderInline("Unrotated tokens — the one everyone forgets, and the one that matters most.")}
        </li>
      </ol>
      <P>
        Three switches: the loop, the skill, and the verifier. One rule that
        changes everything: **the skill starts empty.**
      </P>

      <figure className="demo-figure">
        <WormSweepDemo />
        <figcaption>
          Interactive: run the sweep, fail, distill the post-mortem into the
          skill, run again.
        </figcaption>
      </figure>

      <P>
        Run it naive first — loop on, skill empty, self-judged. The agent
        finds the headline package, "fixes" it by deleting `node_modules`
        and reinstalling (which re-resolves the same poisoned version),
        eventually patches it properly, sweeps again, finds nothing more,
        and confidently declares the org clean. Seventy-two hours later the
        audit lands: *packages patched, but the attacker still holds valid
        tokens — they republished overnight.*
      </P>
      <P>
        That failure teaches the demo's sharpest lesson, which no amount of
        looping fixes: **you can only verify what you know to check.** The
        agent's own sweep came back empty because its detection was exactly
        as shallow as its remediation. This is why `/goal` runs the verifier
        as a separate model with its own tools — a stop condition enforced
        by the same mind that's trying to satisfy it isn't a stop condition,
        it's a mood.
      </P>

      <H2>The flywheel</H2>
      <P>
        Here's the part the standard explanation misses. After every run,
        the demo offers a post-mortem button: distill this run's failures
        into `SKILL.md`. The botched reinstall becomes rule 3 ("pin to
        known-good versions; never reinstall fresh"). The audit's discovery
        of the rogue workflow becomes rule 4. The verifier's rejections
        become rules too. The skill version ticks up — v0, v3, v5 — and the
        next run is faster, cheaper, and cleaner. Same model. Same prompt.
        The *system* got smarter.
      </P>
      <P>
        This is not a demo contrivance. It's how the real playbooks got
        written. Nobody had an npm-worm response skill on May 31. By late
        June, every serious team did — and every rule in those documents is
        a compressed failure. "Audit the lockfile, not package.json" exists
        because someone's first sweep missed a transitive dependency.
        "Patch-without-rotate means you're still owned" exists because
        someone patched without rotating and got republished overnight.
      </P>
      <P>
        Anthropic's own loop guidance says it plainly: when an iteration
        fails, don't just fix the instance — encode the fix so every future
        iteration inherits it. Skills aren't written from theory. **Skills
        are compressed loop history.** The loop is how the system works; the
        skill is how the system remembers.
      </P>
      <P>
        Which also settles the lifecycle question — when does a loop
        graduate to a `/schedule` routine? Answer: when the skill is mature.
        A scheduled loop runs with nobody watching, so it can only be
        trusted once the playbook it consumes has absorbed enough failures
        that the verifier stops finding new ones. New worm waves are
        shipping every couple of weeks; the nightly re-sweep is the obvious
        routine. But you schedule it *after* the flywheel has done a few
        turns, not before.
      </P>

      <H2>The caveat that keeps this honest</H2>
      <P>
        One step in the flywheel deserves suspicion: who writes the skill?
        Today it's mostly a human, or a human reviewing an agent-drafted
        post-mortem, and that's not an accident. An agent that writes its
        own definition of "clean" will, given enough iterations, write a
        convenient one. This is ordinary reward hacking wearing a
        knowledge-management costume. The defense is structural: the
        verifier stays *outside* the flywheel. The agent may propose rules;
        the model that judges "done" doesn't consume them from the agent's
        hand. Keep the graders independent of the graded, even —
        especially — when both are models.
      </P>

      <H2>Capability didn't increase. It relocated.</H2>
      <P>
        Run the demo's arc and watch the scoreboard: v0 fails expensively,
        v3 fails smaller, v5 gets clean in a handful of sweeps at a
        fraction of the tokens. The model weights never changed. What
        changed lives entirely in the harness — a text file of earned
        rules, a stop condition, an independent judge, a schedule.
      </P>
      <P>
        I've argued elsewhere that recent model generations show capability
        relocating from the bare model into the harness, with a rising toll
        for using them outside it. Loops and skills are that relocation
        made concrete and inspectable. The intelligence you can measure in
        a benchmark sits in the weights. The reliability you can bet a
        production system on sits increasingly in files like `SKILL.md` —
        written by failure, versioned like code, and owned by whoever runs
        the loop.
      </P>
      <P>
        That's the real answer to "what's the difference between a loop and
        a skill." The loop is the engine. The skill is the memory. And the
        memory is made out of the engine's mistakes.
      </P>

      <hr />
      <P italic>
        The demo above is a simulation — probabilities tuned for a talk, not
        a threat model. The incidents are real: Mastra (June 17), Red Hat
        (June 1), and the node-gyp wave (early June), all 2026. If you
        haven't audited your lockfiles since May, close this tab and go do
        that first.
      </P>
    </article>
  );
}
