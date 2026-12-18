@setupApplicationTest
Feature: Settings | limits

  Scenario: The Limits page shows the limits by area with default and maximum

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User_1 has setting.get permission set to 1
    And User_1 has setting.update permission set to 1
    And The limit settings are
    --------------------------------------------------------------------------------------------
    | name                         | value | unit    | default | maximum | overridableBy       |
    | limits.externalCalls.timeout | 30    | seconds | 10      | 120     | connection,workflow |
    | limits.retries.max           |       | count   | 3       | 10      |                     |
    --------------------------------------------------------------------------------------------
    When User opens app/settings/limits
    Then The limit limits.externalCalls.timeout is in the area externalCalls
    And The limit limits.retries.max is in the area retries
    And The limit limits.externalCalls.timeout shows default 10 and maximum 120
    And The limit limits.externalCalls.timeout has an info icon
    And The breadcrumb reads Settings > Limits

  Scenario: An admin saves a limit and resets another to its default

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User_1 has setting.get permission set to 1
    And User_1 has setting.update permission set to 1
    And The limit settings are
    --------------------------------------------------------------------------------------------
    | name                         | value | unit    | default | maximum | overridableBy       |
    | limits.externalCalls.timeout | 30    | seconds | 10      | 120     | connection,workflow |
    | limits.retries.max           | 5     | count   | 3       | 10      |                     |
    --------------------------------------------------------------------------------------------
    When User opens app/settings/limits
    And User fills the limit limits.externalCalls.timeout with 60
    And User clears the limit limits.retries.max
    And User saves the limits
    Then The limit limits.externalCalls.timeout is stored as 60
    And The limit limits.retries.max is stored as empty

  Scenario: A value above the maximum is refused and not stored

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User_1 has setting.get permission set to 1
    And User_1 has setting.update permission set to 1
    And The limit settings are
    --------------------------------------------------------------------------------------------
    | name                         | value | unit    | default | maximum | overridableBy       |
    | limits.externalCalls.timeout | 30    | seconds | 10      | 120     | connection,workflow |
    --------------------------------------------------------------------------------------------
    When User opens app/settings/limits
    And User fills the limit limits.externalCalls.timeout with 500
    And User saves the limits
    Then The limit limits.externalCalls.timeout shows an error
    And The limit limits.externalCalls.timeout is stored as 30

  Scenario: Without a calibration the Server capacity box shows an empty state

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User_1 has setting.get permission set to 1
    And User_1 has capacitycalibration.get permission set to 1
    And User_1 has capacitycalibration.create permission set to 1
    When User opens app/settings/limits
    Then The server capacity box shows the empty state

  Scenario: A finished calibration shows its baseline per lane

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User_1 has setting.get permission set to 1
    And User_1 has capacitycalibration.get permission set to 1
    And User_1 has capacitycalibration.create permission set to 1
    And A calibration is done with 2 workers and 90000 database writes per hour
    When User opens app/settings/limits
    Then The server capacity box shows the lane default with 2 workers
    And The server capacity box shows 90000 database writes per hour

  Scenario: Run calibration follows a calibration that is skipped under pressure

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User_1 has setting.get permission set to 1
    And User_1 has capacitycalibration.get permission set to 1
    And User_1 has capacitycalibration.create permission set to 1
    And The next calibration is skipped
    When User opens app/settings/limits
    And User runs the calibration
    Then The server capacity box says the calibration was skipped

  Scenario: Run calibration follows a calibration until it is done

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User_1 has setting.get permission set to 1
    And User_1 has capacitycalibration.get permission set to 1
    And User_1 has capacitycalibration.create permission set to 1
    When User opens app/settings/limits
    And User runs the calibration
    Then The server capacity box shows the lane default with 2 workers

  Scenario: Without capacitycalibration permissions the box is hidden

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User_1 has setting.get permission set to 1
    And User_1 has capacitycalibration.get permission set to 0
    When User opens app/settings/limits
    Then The server capacity box is hidden
