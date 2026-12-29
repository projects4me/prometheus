import ENV from '../../config/environment';
import { skip } from 'qunit';
import { setupApplicationTest, setupRenderingTest, setupTest } from 'ember-qunit';
import setupMirage from 'ember-cli-mirage/test-support/setup-mirage';
import { setupWindowMock } from 'ember-window-mock/test-support';
import { installFakeHermes } from './hermes-fake';
import { setupFakeDocCollab } from './fake-doc-collab';
import useManualPollScheduler from './manual-poll-scheduler';
import useInstantOptionDelay from './instant-option-delay';

// this logic could be anything, but in this case...
// if @ignore, then return skip (for backwards compatibility)
// if have annotations in config, then only run those that have a matching annotation
function checkAnnotations(annotations) {

  // if ignore is set then we want to skip for backwards compatibility
  if (annotations.ignore) {
    return ignoreIt;
  }

  // if have annotations set in config, the only run those that have a matching annotation
  if (ENV.annotations && ENV.annotations.length >= 0) {

    for (let annotation in annotations) {
      if (ENV.annotations.indexOf(annotation) >= 0) {
        // have match, so test it
        return 'testIt';  // return something other than a function
      }
    }

    // no match, so don't run it
    return logIt;
  }
}

// call back functions
function ignoreIt(testElement) {
  skip(`${testElement.title}`, function(/*assert*/) {});
}

function logIt(testElement) {
  console.info(`Not running or skipping: "${testElement.title}"`);  
}

// exported functions
function runFeature(annotations) {
  return checkAnnotations(annotations);
}

function runScenario(featureAnnotations, scenarioAnnotations) {
  return checkAnnotations(scenarioAnnotations);
}

// setup tests
// you can override these function to add additional setup setups, or handle new setup related annotations
function setupFeature(featureAnnotations) {
  return setupYaddaTest(featureAnnotations);
}

function setupScenario(featureAnnotations, scenarioAnnotations) {
  let setupFn = setupYaddaTest(scenarioAnnotations);
  if (setupFn && (featureAnnotations.setupapplicationtest || featureAnnotations.setuprenderingtest || featureAnnotations.setuptest)) {
    throw new Error('You must not assign any @setupapplicationtest, @setuprenderingtest or @setuptest annotations to a scenario as well as its feature!');
  }
  return setupFn;
}

function setupYaddaTest(annotations) {
  if (annotations.setupapplicationtest) {
    return function(hooks) {
        setupApplicationTest(hooks);
        setupMirage(hooks);
        setupWindowMock(hooks);
        // polling fires only when a step runs it, so no request is in flight at teardown
        hooks.beforeEach(function () {
          useManualPollScheduler(this.owner);
          useInstantOptionDelay(this.owner);
        });
        // Split view layouts are kept in localStorage: don't leak one scenario's pane layout into the next
        hooks.beforeEach(function () {
          Object.keys(window.localStorage)
            .filter((key) => key.startsWith('split-view'))
            .forEach((key) => window.localStorage.removeItem(key));
        });
        // @widescreen — the split view collapses panes that don't fit: give the screen a desktop width (the test container is narrower and varies with the report's scrollbar)
        if (annotations.widescreen) {
          hooks.beforeEach(function () {
            let root = document.getElementById('ember-testing');
            if (root) {
              root.style.width = '2400px';
            }
          });
          hooks.afterEach(function () {
            let root = document.getElementById('ember-testing');
            if (root) {
              root.style.width = '';
            }
          });
        }
        // @setupHermesFake — FakeSocket so live features never open real io()
        if (annotations.setuphermesfake) {
          installFakeHermes(hooks);
        }
        // @setupDocCollabFake — fake docs collab connection, no websocket
        if (annotations.setupdoccollabfake) {
          setupFakeDocCollab(hooks);
        }
    };
  }
  if (annotations.setuprenderingtest) {
    return setupRenderingTest;
  }
  if (annotations.setuptest) {
    return setupTest;
  }
}

export {
  runFeature,
  runScenario,
  setupFeature,
  setupScenario
};
