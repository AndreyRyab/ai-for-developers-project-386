# Repository Guidelines

## Project structure

This Hexlet training project is a calendar booking service. Start with the root `README.md`. It links to a demo of the expected booking behavior and contains the installation and usage sections contributors should maintain. The repository currently contains the project brief and CI configuration. Application source, local tests, and assets have yet to be added.

## Local development and coding style

To get a working copy, run:

```sh
git clone https://github.com/AndreyRyab/ai-for-developers-project-386.git
cd ai-for-developers-project-386
```

The project has no configured build, start, lint, or local test command. When introducing the application, document the dependency installation and exact commands in `README.md` so another contributor can run it from a fresh clone.

Follow the existing Markdown heading structure when editing the root README. Use fenced shell blocks for runnable examples. When choosing the implementation language, establish its formatting and naming conventions alongside the first source files.

## Testing

After you complete the tasks in the Hexlet interface, push a commit to trigger `hexlet-check`. Open the status badge in the root README to inspect the GitHub Actions run. See `.github/workflows/README.md` for the activation instructions. Preserve the generated `.github/workflows/hexlet-check.yml` file and the repository name so the course integration continues to work.

## Commits and pull requests

Use a short, imperative commit subject that names the change. Existing examples include `Add README.md` and `Add hexlet-check.yml`. In a pull request, describe the change and how you verified it. For booking behavior, refer to the relevant part of the demonstration linked in the README.
