@setupApplicationTest
@setupDocCollabFake
Feature: Docs | Name this version

  Background:
    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User selects Project 1

  Scenario: The collab connection opens for the doc

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    When User opens that doc
    And The doc is open on the collab connection

  Scenario: Name the current version

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    And The doc has an auto version from a minute ago and a named version from a day ago
    When User opens that doc with History open
    And The collab connection is connected
    And User opens Name this version
    And User names the version "  Before launch  "
    And The collab connection was asked to name the version "Before launch"
    And The server names the version "Before launch"
    And The name modal is closed
    And A toast says the version is named
    And The version "Before launch" is listed and selected

  Scenario: A refused name shows the reason and keeps the modal open

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    When User opens that doc with History open
    And The collab connection is connected
    And User opens Name this version
    And User names the version "Before launch"
    And The server refuses to name the version with "doc_locked"
    And The name modal says "The doc is locked, so its versions cannot be named."

  Scenario: An unknown failure code shows the generic message

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    When User opens that doc with History open
    And The collab connection is connected
    And User opens Name this version
    And User names the version "Before launch"
    And The server refuses to name the version with "weird_code"
    And The name modal says "The version could not be named."

  Scenario: Name this version waits for the connection

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    When User opens that doc with History open
    And The Name this version button is hidden

  Scenario: Name this version is hidden when the connection is read-only

    Given A doc "Release plan" with the content "<p>Ship it.</p>" and no tags
    When User opens that doc with History open
    And The collab connection is connected
    And The server holds the connection read-only
    And The Name this version button is hidden

  Scenario: Name this version is hidden on a locked doc

    Given A locked doc "Release plan" with the content "<p>Ship it.</p>" and the tag "plan"
    When User opens that doc with History open
    And The collab connection is connected
    And The Name this version button is hidden
