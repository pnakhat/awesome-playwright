# Contribution Guidelines

Please note that this project is released with a
[Contributor Code of Conduct](CODE_OF_CONDUCT.md). By participating in this
project you agree to abide by its terms.

## What belongs on the list

- Tools, libraries, integrations, reporters and guides that are specific to Playwright,
  not generic automation or scraping infrastructure.
- Projects that are publicly accessible, documented and actively maintained.
- Nothing centered on CAPTCHA solving, anti-bot evasion or bypassing a site's terms of service.
- If something similar is already listed, explain in the pull request how yours differs.

## Adding an entry

- Put it in the section that fits best:
  - **Integrations**: frameworks and plugins that bring Playwright into another ecosystem.
  - **Language Support**: Playwright ports and bindings. Official ports come first.
  - **Utils**: libraries and tools you use alongside Playwright.
  - **Reporters**: Playwright Test reporters and result sinks.
  - **Showcases**: well-known projects that use Playwright.
  - **Guides**: articles, tutorials, videos and newsletters.
- Keep each section in alphabetical order (case-insensitive, ignoring a leading `@`).
- Use the format `- [Name](https://link) - Description.`
  - Link directly to the project over `https`, without URL shorteners or tracking parameters.
  - Keep the description short and factual. Start with a capital letter and end with a period.
  - Avoid marketing language such as "best", "revolutionary" or "enterprise-grade".
- Add one project per pull request.

## Checking your change

The README is checked in CI. To run the same checks locally (Node.js 20 or newer):

```sh
npm run validate  # ordering, formatting, link hygiene and duplicates
npm run lint      # awesome-lint
npm test          # unit tests for the validator
```

Links are checked with [lychee](https://github.com/lycheeverse/lychee) on pull requests
that change the README and once a week.

## Updating your PR

A lot of times, making a PR adhere to the standards above can be difficult.
If the maintainers notice anything that we'd like changed, we'll ask you to
edit your PR before we merge it. There's no need to open a new PR, just edit
the existing one. If you're not sure how to do that,
[here is a guide](https://github.com/RichardLitt/knowledge/blob/master/github/amending-a-commit-guide.md)
on the different ways you can update your PR so that we can merge it.
