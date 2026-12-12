@setupApplicationTest
Feature: Docs | Linked docs

  Background:
    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User selects Project 1
    And A doc "Release plan" with the content "<p>Ship it.</p>" and no tags

  Scenario: A doc without links shows the empty state

    When User opens that doc
    Then The Linked docs button says "Links"
    When User opens Linked docs
    Then Linked docs is empty
    And The URL has the Linked docs open

  Scenario: Outgoing links and backlinks show with their type and project

    Given The project "Hermes" with the code "HRM" has a doc "Relay protocol"
    And The current project has a doc "Roles"
    And The project "Gaia" with the code "GAI" has a doc "Process platform"
    And That doc links to "Relay protocol" as "references"
    And That doc links to "Roles" as "relates"
    And The doc "Process platform" links to that doc as "references"
    When User opens that doc
    And User opens Linked docs
    Then The "outgoing" linked docs are "Relay protocol, Roles"
    And The "backlinks" linked docs are "Process platform"
    And The linked doc "Relay protocol" reads "References" in "Hermes"
    And The linked doc "Roles" reads "Relates to" in the current project
    And The linked doc "Process platform" reads "References" in "Gaia"
    And The Linked docs button says "Links (3)"

  Scenario: Link the doc to a doc of another project

    Given The project "Hermes" with the code "HRM" has a doc "Relay protocol"
    When User opens that doc
    And User opens Linked docs
    And User links that doc to "Relay protocol" as "Relates to"
    Then The "outgoing" linked docs are "Relay protocol"
    And The linked doc "Relay protocol" reads "Relates to" in "Hermes"
    And Gaia has a "relates" link from that doc to "Relay protocol"

  Scenario: Gaia refuses a duplicate link and the panel says why

    Given The project "Hermes" with the code "HRM" has a doc "Relay protocol"
    And That doc links to "Relay protocol" as "references"
    When User opens that doc
    And User opens Linked docs
    And User links that doc to "Relay protocol" as "References"
    Then Linked docs says "These docs are already linked this way."
    And Gaia has 1 doc link

  Scenario: Remove an outgoing link after the confirm

    Given The current project has a doc "Roles"
    And That doc links to "Roles" as "relates"
    When User opens that doc
    And User opens Linked docs
    And User removes the link to "Roles"
    Then Linked docs is empty
    And Gaia has 0 doc links

  Scenario: A backlink cannot be removed from the target doc

    Given The current project has a doc "Roles"
    And The doc "Roles" links to that doc as "relates"
    When User opens that doc
    And User opens Linked docs
    Then The "backlinks" linked docs are "Roles"
    And The linked doc "Roles" has no remove button

  Scenario: Without doc.update the links are read-only

    Given The current project has a doc "Roles"
    And That doc links to "Roles" as "relates"
    And User_1 has doc.update permission set to 0
    When User opens that doc
    And User opens Linked docs
    Then The "outgoing" linked docs are "Roles"
    And Linked docs has no add form
    And The linked doc "Roles" has no remove button

  Scenario: A failed load offers Retry

    Given Loading the doc links fails
    When User opens that doc
    And User opens Linked docs
    Then Linked docs shows the load error
    When Loading the doc links succeeds again
    And User retries loading the linked docs
    Then Linked docs is empty
