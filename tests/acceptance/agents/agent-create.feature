@setupApplicationTest
Feature: Agents | create

  Scenario: User creates an agent in a workspace and it joins the workspace's projects

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And Workspace ENG exists with 2 projects
    When User navigates to app/agent/create
    And User enters "Agent Hermes" in agent name field
    And User enters "agent.hermes@projects4.me" in agent email field
    And User picks "ENG workspace" in the agent workspace field
    And User saves the agent
    Then Agent "Agent Hermes" is saved with the email "agent.hermes@projects4.me"
    And Agent "Agent Hermes" belongs to the workspace "ENG"
    And Agent "Agent Hermes" is a member of the projects "ENG project 1, ENG project 2"
    And Agent "Agent Hermes" has the model config simple "sonnet", complex "opus" and escalation "opus"

  Scenario: A new agent needs a workspace

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And Workspace ENG exists with 1 projects
    When User navigates to app/agent/create
    And User enters "Agent Hermes" in agent name field
    And User enters "agent.hermes@projects4.me" in agent email field
    And User saves the agent
    Then User sees the error message "Workspace: This field is required"

  Scenario: The New button of a workspace's Agents tab creates the agent in that workspace

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And Workspace ENG exists with 1 projects
    And Workspace OPS exists with 0 projects
    When User navigates to app/workspace/ENG/settings/agents
    And User clicks the New agent button on the Agents tab
    Then The agent workspace field shows "ENG workspace"
    When User enters "Agent Hermes" in agent name field
    And User enters "agent.hermes@projects4.me" in agent email field
    And User saves the agent
    Then Agent "Agent Hermes" belongs to the workspace "ENG"
    When User navigates to app/agent/create
    Then The agent workspace field shows the placeholder "Select a workspace"

  Scenario: A workspace in the URL that the user can't pick is dropped

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And Workspace ENG exists with 1 projects
    When User navigates to app/agent/create?workspace=no-such-workspace
    Then The agent workspace field shows the placeholder "Select a workspace"
    When User enters "Agent Hermes" in agent name field
    And User enters "agent.hermes@projects4.me" in agent email field
    And User saves the agent
    Then User sees the error message "Workspace: This field is required"

  Scenario: Gaia refuses the agent's workspace

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And Workspace ENG exists with 1 projects
    And Gaia refuses to create an agent with "Only a workspace admin or a member of the workspace can create an agent in it."
    When User navigates to app/agent/create
    And User enters "Agent Hermes" in agent name field
    And User enters "agent.hermes@projects4.me" in agent email field
    And User picks "ENG workspace" in the agent workspace field
    And User saves the agent
    Then User sees the error message "Only a workspace admin or a member of the workspace can create an agent in it."

  Scenario: An agent from before workspaces can still be edited

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And Agent "Agent Ajax" with the email "agent.ajax@projects4.me" has no workspace
    When User opens the edit page of agent "Agent Ajax"
    Then The agent workspace field shows the placeholder "Select a workspace"
    And The agent workspace field is disabled
    When User enters "Agent Ajax Two" in agent name field
    And User saves the agent
    Then User is on the page of agent "Agent Ajax Two"

  Scenario: User creates an agent with roles and Active set

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And Workspace ENG exists with 1 projects
    And Roles "Developer" exist
    When User navigates to app/agent/create
    And User enters "Agent Hermes" in agent name field
    And User enters "agent.hermes@projects4.me" in agent email field
    And User picks "ENG workspace" in the agent workspace field
    And User picks "Developer" in the agent roles field
    And User saves the agent
    Then Agent "Agent Hermes" is saved with the email "agent.hermes@projects4.me"
    And Agent "Agent Hermes" has the roles "Developer"
    And Agent "Agent Hermes" is active
    And User sees the success message "Agent Agent Hermes saved"
    And User is on the page of agent "Agent Hermes"

  Scenario: The agent is saved but a role assignment fails to save

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And Workspace ENG exists with 1 projects
    And Roles "Developer" exist
    And Saving a role assignment fails
    When User navigates to app/agent/create
    And User enters "Agent Hermes" in agent name field
    And User enters "agent.hermes@projects4.me" in agent email field
    And User picks "ENG workspace" in the agent workspace field
    And User picks "Developer" in the agent roles field
    And User saves the agent
    Then Agent "Agent Hermes" is saved with the email "agent.hermes@projects4.me"
    And User sees the error message "Agent Agent Hermes saved, but these could not be saved: Roles"
    And User is on the page of agent "Agent Hermes"

  Scenario: User picks a workspace and roles from sorted, searchable lists

    Given There is no pre-existing data
    And default scenario is loaded
    And Workspace ZETA exists with 0 projects
    And Workspace ALPHA exists with 0 projects
    And Workspace MANGO exists with 0 projects
    And Roles "Reviewer, Developer" exist
    And User_1 is logged in
    When User navigates to app/agent/create
    And User enters "Agent Hermes" in agent name field
    And User enters "agent.hermes@projects4.me" in agent email field
    Then The agent workspace list shows "ALPHA workspace, MANGO workspace, ZETA workspace" in that order
    When User searches "man" in the agent workspace field
    Then The agent workspace list shows "MANGO workspace" in that order
    When User picks "MANGO workspace" in the agent workspace field
    Then The agent workspace field shows "MANGO workspace"
    And The agent roles list shows "Developer, Reviewer" in that order
    When User searches "rev" in the agent roles field
    Then The agent roles list shows "Reviewer" in that order
    When User picks "Reviewer" in the agent roles field
    Then The agent roles field shows "Reviewer"
    When User saves the agent
    Then Agent "Agent Hermes" belongs to the workspace "MANGO"
    And Agent "Agent Hermes" has the roles "Reviewer"
    When User opens the edit page of agent "Agent Hermes"
    Then The agent workspace field shows "MANGO workspace"
    And The agent workspace field is disabled
    And The agent roles field shows "Reviewer"

  Scenario: User saves delegation scopes on an agent

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And Workspace ENG exists with 0 projects
    When User navigates to app/agent/create
    And User enters "Agent Hermes" in agent name field
    And User enters "agent.hermes@projects4.me" in agent email field
    And User picks "ENG workspace" in the agent workspace field
    And User picks "issue.*" in the agent scopes field
    And User types the scope "custom.thing" in the agent scopes field
    And User saves the agent
    Then Agent "Agent Hermes" has the delegation scopes "issue.*, custom.thing"
    And User is on the page of agent "Agent Hermes"
    And The agent page shows the delegation scopes "issue.*, custom.thing"

  Scenario: An agent without delegation scopes shows No delegation

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And Workspace ENG exists with 0 projects
    When User navigates to app/agent/create
    And User enters "Agent Hermes" in agent name field
    And User enters "agent.hermes@projects4.me" in agent email field
    And User picks "ENG workspace" in the agent workspace field
    And User saves the agent
    Then The agent page shows "No delegation" as its delegation scopes

  Scenario: User binds a new agent to a runtime of its own

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And Workspace ENG exists with 0 projects
    And Service client "Talos" of kind runtime is active
    And Service client "Ares" of kind ares is active
    And Service client "Old runtime" of kind runtime is disabled
    And Service client "Hermes" of kind hermes is active
    When User navigates to app/agent/create
    And User enters "Agent Clio" in agent name field
    And User enters "agent.clio@projects4.me" in agent email field
    And User picks "ENG workspace" in the agent workspace field
    Then The agent runtime list shows "Ares, Talos" in that order
    When User picks "Ares" in the agent runtime field
    And User saves the agent
    Then Agent "Agent Clio" is served by "Ares"

  Scenario: User changes and clears an agent's runtime

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And Workspace ENG exists with 0 projects
    And Service client "Talos" of kind runtime is active
    And Service client "Old runtime" of kind runtime is disabled
    And There is an agent "Agent Clio" in the workspace "ENG" bound to "Old runtime"
    When User opens the edit page of agent "Agent Clio"
    Then The agent runtime field shows "Old runtime"
    When User picks "Talos" in the agent runtime field
    And User saves the agent
    Then Agent "Agent Clio" is served by "Talos"
    When User opens the edit page of agent "Agent Clio"
    And User clears the agent runtime field
    And User saves the agent
    Then Agent "Agent Clio" is served by its workspace's runtime

  Scenario: Gaia refuses a runtime that was disabled while the new agent's form was open

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And Workspace ENG exists with 0 projects
    And Service client "Ares" of kind ares is active
    When User navigates to app/agent/create
    And User enters "Agent Clio" in agent name field
    And User enters "agent.clio@projects4.me" in agent email field
    And User picks "ENG workspace" in the agent workspace field
    And User picks "Ares" in the agent runtime field
    And Service client "Ares" is disabled while the form is open
    And User saves the agent
    Then User sees the error message "runtimeId must be the id of an active service client of kind runtime or ares."

  Scenario: Gaia refuses a runtime that was disabled while the agent's form was open

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And Workspace ENG exists with 0 projects
    And Service client "Talos" of kind runtime is active
    And Service client "Ares" of kind ares is active
    And There is an agent "Agent Clio" in the workspace "ENG" bound to "Talos"
    When User opens the edit page of agent "Agent Clio"
    And User picks "Ares" in the agent runtime field
    And Service client "Ares" is disabled while the form is open
    And User saves the agent
    Then User sees the error message "runtimeId must be the id of an active service client of kind runtime or ares."
    And Agent "Agent Clio" is served by "Talos"

  Scenario: A user who may not read service clients edits an agent without touching its runtime

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And User_1 has serviceclient.get permission set to 0
    And Workspace ENG exists with 0 projects
    And Service client "Talos" of kind runtime is active
    And There is an agent "Agent Clio" in the workspace "ENG" bound to "Talos"
    When User opens the edit page of agent "Agent Clio"
    Then The agent form has no runtime field
    When User enters "Agent Clio Two" in agent name field
    And User saves the agent
    Then User is on the page of agent "Agent Clio Two"
    And Agent "Agent Clio Two" is served by "Talos"

  Scenario: The agent form opens when the service clients fail to load

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And Workspace ENG exists with 0 projects
    And Service client "Talos" of kind runtime is active
    And There is an agent "Agent Clio" in the workspace "ENG" bound to "Talos"
    And Gaia fails to list the service clients
    When User opens the edit page of agent "Agent Clio"
    Then The agent runtime field shows "Its current runtime (not in the list)"
    When User enters "Agent Clio Two" in agent name field
    And User saves the agent
    Then User is on the page of agent "Agent Clio Two"
    And Agent "Agent Clio Two" is served by "Talos"

  Scenario: User makes a new agent the AI agent of every project of its workspace

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And Workspace ENG exists with 0 projects
    When User navigates to app/agent/create
    And User enters "Agent Clio" in agent name field
    And User enters "agent.clio@projects4.me" in agent email field
    And User picks "ENG workspace" in the agent workspace field
    And User picks "issue.*" in the agent scopes field
    And User turns AI for all projects on
    And User saves the agent
    Then Agent "Agent Clio" has AI for all projects on

  Scenario: User turns AI for all projects off for an agent

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And Workspace ENG exists with 0 projects
    And There is an agent "Agent Clio" in the workspace "ENG" with AI for all projects
    When User opens the edit page of agent "Agent Clio"
    Then The AI for all projects switch is on
    When User turns AI for all projects off
    And User saves the agent
    Then Agent "Agent Clio" has AI for all projects off

  Scenario: Gaia refuses a second agent with AI for all projects in the workspace

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And Workspace ENG exists with 0 projects
    And There is an agent "Agent Clio" in the workspace "ENG" with AI for all projects
    When User navigates to app/agent/create
    And User enters "Agent Iris" in agent name field
    And User enters "agent.iris@projects4.me" in agent email field
    And User picks "ENG workspace" in the agent workspace field
    And User picks "issue.*" in the agent scopes field
    And User turns AI for all projects on
    And User saves the agent
    Then User sees the error message "Another agent of this workspace already has AI for all projects turned on."

  Scenario: Gaia refuses AI for all projects for an agent without delegation scopes

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And Workspace ENG exists with 0 projects
    When User navigates to app/agent/create
    And User enters "Agent Clio" in agent name field
    And User enters "agent.clio@projects4.me" in agent email field
    And User picks "ENG workspace" in the agent workspace field
    And User turns AI for all projects on
    And User saves the agent
    Then User sees the error message "AI for all projects needs a delegable agent (one with delegation scopes)."

  Scenario: Gaia refuses AI for all projects from a user who is not a workspace admin

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And Workspace ENG exists with 0 projects
    And Gaia refuses to create an agent with "Only a workspace admin can turn AI for all projects on or off."
    When User navigates to app/agent/create
    And User enters "Agent Clio" in agent name field
    And User enters "agent.clio@projects4.me" in agent email field
    And User picks "ENG workspace" in the agent workspace field
    And User picks "issue.*" in the agent scopes field
    And User turns AI for all projects on
    And User saves the agent
    Then User sees the error message "Only a workspace admin can turn AI for all projects on or off."

  Scenario: Gaia refuses AI for all projects for an agent while another agent of the workspace has it

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And Workspace ENG exists with 0 projects
    And There is an agent "Agent Clio" in the workspace "ENG" with AI for all projects
    And There is an agent "Agent Iris" in the workspace "ENG" with the delegation scopes "issue.*"
    When User opens the edit page of agent "Agent Iris"
    And User turns AI for all projects on
    And User saves the agent
    Then User sees the error message "Another agent of this workspace already has AI for all projects turned on."
    And The AI for all projects switch is on
    And Agent "Agent Iris" has AI for all projects off
