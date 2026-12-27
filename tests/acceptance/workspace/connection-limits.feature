@setupApplicationTest
Feature: Workspace | Connection | Limits

  Background:
    Given There is no pre-existing data
    And project scenario is loaded
    And User_1 is logged in
    And Workspace ENG exists with 0 projects
    And Connection 1 of workspace ENG may override the limits
    ---------------------------------------------------------------------------------------------
    | name                         | override | value | source     | default | maximum | unit    |
    | limits.externalCalls.timeout | 30       | 30    | connection | 10      | 120     | seconds |
    | limits.retries.max           |          | 3     | system     | 3       | 10      | count   |
    ---------------------------------------------------------------------------------------------

  Scenario: The box shows each limit with its effective value, source and override

    When User navigates to app/workspace/ENG/connection/1
    Then The connection limit limits.externalCalls.timeout shows override 30 and in effect 30 seconds from This connection
    And The connection limit limits.retries.max shows override empty and in effect 3 count from System

  Scenario: An override is saved and the effective value follows

    When User navigates to app/workspace/ENG/connection/1
    And User fills the connection limit limits.retries.max with 5
    And User saves the connection limits
    Then The connection limit limits.retries.max is stored as 5
    And The connection limit limits.retries.max shows override 5 and in effect 5 count from This connection

  Scenario: Reset to inherited removes the override

    When User navigates to app/workspace/ENG/connection/1
    And User resets the connection limit limits.externalCalls.timeout
    And User saves the connection limits
    Then The connection limit limits.externalCalls.timeout is stored as empty
    And The connection limit limits.externalCalls.timeout shows override empty and in effect 10 seconds from System

  Scenario: A value above the maximum shows Gaia's message on the limit

    When User navigates to app/workspace/ENG/connection/1
    And User fills the connection limit limits.retries.max with 50
    And User saves the connection limits
    Then The connection limit limits.retries.max shows an error
    And The connection limit limits.retries.max is stored as empty

  Scenario: A failed save keeps what was typed and the stored limits

    Given Gaia fails to save the connection
    When User navigates to app/workspace/ENG/connection/1
    And User fills the connection limit limits.retries.max with 5
    And User saves the connection limits
    Then The connection limits show an error
    And The connection limit limits.retries.max keeps the typed value 5
    And The connection limit limits.retries.max is stored as empty
