# Repository and development workflow

- main: initial documentation and approved baseline. planning: active design exploration, Next.js studio and concept review.
- Initialize baseline on main, then fast-forward planning if it has not diverged. Once active planning exists, integrate baseline updates deliberately; do not force-push or overwrite review history.
- Future prototype/game branches are to be named and approved before creation. Avoid committing game implementation while the project is still in the documentation stage.
- Keep docs/prompt.md as original prompt archive. Record approved decisions and update dependent docs before implementation.
- Use small verified commits with descriptive messages. Review tests and linked requirements for each significant change. Do not commit node_modules, generated builds, secrets, or large unreviewed binary assets.
- CI, when added, must be opt-in using a manual dispatch, explicit marker such as [CI], or an agreed release trigger; not on every ordinary commit. No workflow is needed for the initial documentation.
- Record exact setup and run commands in root README once tools are chosen. Keep implementation instructions in docs/code and test cases in docs/tests.

For a public repository, review story/IP, generated image rights, personal data and secrets before committing. Repository visibility is a user decision.

## Game stack workflow
Keep the existing Next.js studio at root. Game code will live separately under `game/` with independent C# core, headless CLI, tests, and Unity project. See [stack](UNITY_CSHARP_STACK.md). Use `dotnet test` for core tests independently of Unity; Unity integration tests and builds remain explicit opt-in CI jobs. Do not scaffold the game until the implementation phase is requested.
