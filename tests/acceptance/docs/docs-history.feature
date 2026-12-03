@setupApplicationTest
Feature: Docs | History

  Background:
    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User selects Project 1

  Scenario: Open and close History

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    And The doc has versions from several days
    When User opens that doc
    Then History is closed
    When User opens History
    Then History is open with 6 versions
    And The URL has history open
    When User closes History
    Then History is closed
    And The URL has no history

  Scenario: History open in the URL opens the pane

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    And The doc has versions from several days
    When User opens that doc with History open
    Then History is open with 6 versions

  Scenario: Versions are grouped by day with kind labels

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    And The doc has an auto version from a minute ago and a named version from a day ago
    When User opens that doc
    And User opens History
    Then The versions are grouped as "Today, Yesterday"
    And The versions show the titles "Auto-saved, Yesterday draft"
    And The named version "Yesterday draft" stands out
    And The versions show the author "Jane Writer"

  Scenario: Every kind has its label

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    And The doc has versions from several days
    When User opens that doc
    And User opens History
    Then There are 6 day groups
    And The versions show the titles "Restored, Before AI changes, Reviewed by the team, Auto-saved, First draft, Auto-saved"

  Scenario: The Named filter shows only named versions

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    And The doc has versions from several days
    When User opens that doc
    And User opens History
    And User filters the versions by Named
    Then The versions show the titles "Reviewed by the team, First draft"
    And The URL has the filter named

  Scenario: No named versions

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    And The doc has only auto-saved versions
    When User opens that doc
    And User opens History
    And User filters the versions by Named
    Then The versions show the no named versions message

  Scenario: A doc without versions

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    When User opens that doc
    And User opens History
    Then The versions show the empty message

  Scenario: A failed load shows the error and Retry loads again

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    And The doc has versions from several days
    And The versions request fails
    When User opens that doc
    And User opens History
    Then The versions show the error with Retry
    When The versions request succeeds again
    And User retries loading the versions
    Then History is open with 6 versions

  Scenario: No History button without docversion.read

    Given User_1 has docversion.get permission set to false
    And A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    When User opens that doc
    Then The doc page has no History button

  Scenario: Selecting a version shows its content read-only

    Given A doc "Release plan" with the content "<p>Current text.</p>" and no tags
    And The doc has a named version "Yesterday draft" with the content "<p>Old text.</p>"
    And The requests are recorded
    When User opens that doc
    And User opens History
    And User selects the version "Yesterday draft"
    Then The version "Yesterday draft" is shown read-only with the content "Old text."
    And The banner shows the author "Jane Writer"
    And The URL has the version
    And The version was loaded by id and the list never by html

  Scenario: A reload keeps the selected version

    Given A doc "Release plan" with the content "<p>Current text.</p>" and no tags
    And The doc has a named version "Yesterday draft" with the content "<p>Old text.</p>"
    When User opens that doc with that version selected
    Then The version "Yesterday draft" is shown read-only with the content "Old text."
    When User reloads the page
    Then The version "Yesterday draft" is shown read-only with the content "Old text."

  Scenario: Back to current clears the selection

    Given A doc "Release plan" with the content "<p>Current text.</p>" and no tags
    And The doc has a named version "Yesterday draft" with the content "<p>Old text.</p>"
    When User opens that doc with that version selected
    And User goes back to the current content
    Then The current content is shown
    And The URL has no version

  Scenario: A version that no longer exists

    Given A doc "Release plan" with the content "<p>Current text.</p>" and no tags
    When User opens that doc with the version "99999" selected
    Then The version shows the not found message with Back to current
    When User goes back to the current content
    Then The current content is shown

  Scenario: A failed version load shows the error and Retry loads again

    Given A doc "Release plan" with the content "<p>Current text.</p>" and no tags
    And The doc has a named version "Yesterday draft" with the content "<p>Old text.</p>"
    And The version request fails
    When User opens that doc with that version selected
    Then The version shows the error with Retry
    When The version request succeeds again
    And User retries loading the version
    Then The version "Yesterday draft" is shown read-only with the content "Old text."

  Scenario: The version html is sanitized

    Given A doc "Release plan" with the content "<p>Current text.</p>" and no tags
    And The doc has a version with a script in its content
    When User opens that doc with that version selected
    Then The version shows no script

  Scenario: Compare a version with the current content

    Given A doc "Release plan" with the content "<p data-block-id=\"a\">Kept text</p><p data-block-id=\"b\">Brand new</p>" and no tags
    And The doc has a named version "Yesterday draft" with the content "<p data-block-id=\"a\">Kept text</p><p data-block-id=\"c\">Dropped</p>"
    When User opens that doc with that version selected
    And User starts comparing the version
    Then The comparison counts 1 added, 1 removed and 0 changed
    And The comparison notes that the current content is the last saved content
    And The URL compares with the current content
    When User closes the comparison
    Then The version "Yesterday draft" is shown read-only with the content "Dropped"

  Scenario: Compare two versions

    Given A doc "Release plan" with the content "<p data-block-id=\"a\">Now</p>" and no tags
    And The doc has a named version "Yesterday draft" with the content "<p data-block-id=\"a\">Old words</p>"
    And The doc has a second named version "Last week" with the content "<p data-block-id=\"a\">New words</p>"
    When User opens that doc comparing the versions
    Then The comparison counts 0 added, 0 removed and 1 changed
    And The base picker does not offer "Last week"

  Scenario: Swap the base

    Given A doc "Release plan" with the content "<p data-block-id=\"a\">Now</p>" and no tags
    And The doc has a named version "Yesterday draft" with the content "<p data-block-id=\"a\">Old words</p>"
    And The doc has a second named version "Last week" with the content "<p data-block-id=\"a\">New words</p>"
    When User opens that doc comparing the version with the current content
    And User swaps the base to the version "Last week"
    Then The URL has the second version as the base
    And The comparison counts 0 added, 0 removed and 1 changed

  Scenario: No differences

    Given A doc "Release plan" with the content "<p data-block-id=\"a\">Same</p>" and no tags
    And The doc has a named version "Yesterday draft" with the content "<p data-block-id=\"a\">Same</p>"
    When User opens that doc with that version selected
    And User starts comparing the version
    Then The comparison shows no differences

  Scenario: A failed load shows the error and Retry loads again

    Given A doc "Release plan" with the content "<p data-block-id=\"a\">Current</p>" and no tags
    And The doc has a named version "Yesterday draft" with the content "<p data-block-id=\"b\">Old</p>"
    And The version request fails
    When User opens that doc comparing the version with the current content
    Then The comparison shows the error with Retry
    When The version request succeeds again
    And User retries the comparison
    Then The comparison counts 1 added, 1 removed and 0 changed
