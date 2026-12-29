@setupApplicationTest
Feature: Workspace | Connection | New flow

  Background:
    Given There is no pre-existing data
    And project scenario is loaded
    And User_1 is logged in
    And Workspace ENG exists with 0 projects

  Scenario: New flow starts an integration flow with the inbound webhook trigger

    Given Connection 1 of workspace ENG is active and its connector declares 2 triggers
    When User navigates to app/workspace/ENG/connection/1
    And User clicks New flow on the connection page
    Then The editor opens an integration flow with the steps inbound_webhook

  Scenario: A disabled connection still offers New flow

    Given Connection 1 of workspace ENG is disabled and its connector declares 2 triggers
    When User navigates to app/workspace/ENG/connection/1
    And User clicks New flow on the connection page
    Then The editor opens an integration flow with the steps inbound_webhook

  Scenario: A connector without triggers starts with an empty graph

    Given Connection 1 of workspace ENG is active and its connector declares 0 triggers
    When User navigates to app/workspace/ENG/connection/1
    And User clicks New flow on the connection page
    Then The editor opens an integration flow with the steps none
