# Decisions Log

Append-only log of significant technical or product decisions.

### [2026-07-03] Adopted `project-brain`
- **Decision:** Implemented a standard `brain/` directory structure.
- **Why:** To provide a persistent memory protocol for AI assistants, ensuring they can seamlessly read context without suffering from AI amnesia or context bloat.
- **Rejected Alternatives:** Storing context entirely in unstructured READMEs or relying solely on the LLM's context window (which leads to missed information and re-explaining the same concepts).
