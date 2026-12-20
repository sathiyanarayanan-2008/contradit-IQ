# Contributing to ContradictIQ AI

Thank you for contributing to **ContradictIQ AI** (DECODEP HACKDAY 2.0 — FOR07).

## Responsible Scope Rules

1. **Fictional Data Only:** Never commit real criminal evidence, confidential documents, personally identifiable information, or unredacted investigation records.
2. **No Credibility or Guilt Scoring:** Never add features that compute witness honesty scores, classify people as liars/criminals, or assert legal guilt.
3. **Traceable Grounding:** Every extracted claim and assistant citation must point to an exact substring (`startOffset`, `endOffset`, `sourceExcerpt`) of an existing statement.
4. **No Secret Commits:** Never commit `.env`, API keys, service-role keys, or database passwords.

## Development Workflow

```bash
npm install
npm run typecheck
npm run lint
npm test
npm run benchmark
npm run build
```

## Pull Request Checklist

- [ ] TypeScript passes (`npm run typecheck`)
- [ ] ESLint passes (`npm run lint`)
- [ ] Unit tests pass (`npm test`)
- [ ] Production build passes (`npm run build`)
- [ ] Any new extraction/comparison rule includes unit tests and false-positive checks
