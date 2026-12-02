@setupApplicationTest
Feature: Project | mass update projects

  Background:
    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And There are 3 projects in system
    When User navigates to app/project

  Scenario: The list toolbar exposes the bulk actions

    When User clicks on the "select all projects" button
    Then the project list toolbar has the Delete, Mass Update and Export bulk actions

  Scenario: Mass updating projects from the top toolbar

    When User clicks on the "select all projects" button
    And User clicks on the "mass update projects" button
    And User selects New value for project status
    And User clicks on save button
    Then all projects in the list should have status New

  Scenario: Deleting selected projects from the top toolbar

    When User clicks on the "select all projects" button
    And User clicks on the "delete projects" button
    And User confirms the delete action
    Then the projects list should be empty
