# Prometheus

[![Maintainability](https://api.codeclimate.com/v1/badges/7af2dc872656791a4540/maintainability)](https://codeclimate.com/github/projects4me/prometheus/maintainability)
[![bitHound Overall Score](https://www.bithound.io/github/projects4me/prometheus/badges/score.svg)](https://www.bithound.io/github/projects4me/prometheus)
[![Dependency Status](https://beta.gemnasium.com/badges/github.com/projects4me/prometheus.svg)](https://beta.gemnasium.com/projects/github.com/projects4me/prometheus)
[![Build Status](https://travis-ci.org/projects4me/prometheus.svg?branch=upgrade3)](https://travis-ci.org/projects4me/prometheus)
[![Test Coverage](https://api.codeclimate.com/v1/badges/7af2dc872656791a4540/test_coverage)](https://codeclimate.com/github/projects4me/prometheus/test_coverage)


Prometheus is the client side component of Projects4Me. It is built on top of EmberJS.

## Prerequisites

You will need the following things properly installed on your computer.

* [Git](https://git-scm.com/)
* [Node.js](https://nodejs.org/) 22 (with NPM; see `.nvmrc`)
* [Bower](https://bower.io/)
* [Ember CLI](https://ember-cli.com/)
* [PhantomJS](http://phantomjs.org/)

## Installation

* `git clone https://github.com/projects4me/prometheus`
* `cd prometheus`
* `npm ci` (installs exactly the versions in `package-lock.json`)
* `bower install`

## Running / Development

* `ember serve`
* Visit your app at [http://localhost:4200](http://localhost:4200).

### Running Tests

* `npm test` (parallel run via ember-exam with merged coverage)
* `ember test` / `ember test --server` (plain single-browser run)
* Rerun a failing order: `ember exam --load-balance --parallel=2 --write-execution-file`, then `ember exam --replay-execution`

### Linting

* `npm run lint`
* `npm run lint:fix`

### Building

* `ember build` (development)
* `ember build --environment production` (production)

### Deploying



## Authentication (OAuth refresh)

Ember Data API calls go through `ApplicationAdapter`, which awaits `session.ensureFreshToken()` so concurrent and multi-tab refresh attempts stay coordinated. Code paths that call `fetch()` directly (for example exports, wiki, or milestone overview helpers) do not use that flow yet; a follow-up should route them through the same session refresh or a shared helper.

## Further Reading / Useful Links

* [ember.js](http://emberjs.com/)
* [ember-cli](https://ember-cli.com/)
* Development Browser Extensions
  * [ember inspector for chrome](https://chrome.google.com/webstore/detail/ember-inspector/bmdblncegkenkacieihfhpjfppoconhi)
  * [ember inspector for firefox](https://addons.mozilla.org/en-US/firefox/addon/ember-inspector/)
