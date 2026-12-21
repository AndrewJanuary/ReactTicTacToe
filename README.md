# ReactTicTacToe
Sample React App for experiments and learning on the following topics:

- React basics
- React Testing Library
- Playwright
- CI & CD pipelines via GitLab
- CI & CD pipelines via GitHub Actions
- AWS S3, IAM and Cloudfront



# Status - GitHub Actions

[![CI/CD](https://github.com/AndrewJanuary/ReactTicTacToe/actions/workflows/ci-cd.yml/badge.svg?branch=main)](https://github.com/AndrewJanuary/ReactTicTacToe/actions/workflows/ci-cd.yml)

The [CI/CD workflow](.github/workflows/ci-cd.yml) builds, unit tests and runs Playwright against a local build on every pull request. On pushes to `main` it deploys to AWS (S3 and CloudFront) and runs Playwright against production.

# Status - GitLab

[![pipeline status](https://gitlab.com/AJanuary/GitLab-ReactTicTacToe/badges/main/pipeline.svg)](https://gitlab.com/AJanuary/GitLab-ReactTicTacToe/-/commits/main)

[![coverage report](https://gitlab.com/AJanuary/GitLab-ReactTicTacToe/badges/main/coverage.svg)](https://gitlab.com/AJanuary/GitLab-ReactTicTacToe/-/commits/main)

# Production

This app is currently deployed and running at the following URL:

[https://d1i2gi3rbd2tki.cloudfront.net/](https://d1i2gi3rbd2tki.cloudfront.net/)