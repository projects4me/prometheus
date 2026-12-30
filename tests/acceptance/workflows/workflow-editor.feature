@setupApplicationTest
Feature: Workflows | edit the flow of a workflow

  Scenario: Adding and connecting steps saves the new nodes and edges

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    When User opens app/workflow/1
    And User adds a filter step from the palette
    And User connects the next port of the issue.created step to the filter step
    And User adds a end step from the palette
    And User connects the pass port of the filter step to the end step
    And User saves the workflow
    Then The workflow 1 has the steps issue.created, filter, end
    And The workflow 1 has the connections issue.created next filter, filter pass end

  Scenario: Removing a connection deletes it on save

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    When User opens app/workflow/1
    And User adds a end step from the palette
    And User connects the next port of the issue.created step to the end step
    And User saves the workflow
    And User selects the connection from the next port
    And User removes the selected connection
    And User saves the workflow
    Then The workflow 1 has the steps issue.created, end
    And The workflow 1 has no connections

  Scenario: Publishing a draft workflow makes version 1 active

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    When User opens app/workflow/1
    And User publishes the workflow
    Then The workflow 1 is at version 1 and Active
    And The status label reads Version 1 active
    And Publish is disabled

  Scenario: A workflow that fits publishes from the dialog

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    And Gaia projects a fits load for the workflow
    When User opens app/workflow/1
    And User opens the publish dialog
    Then The publish dialog shows a fits verdict
    And The publish dialog shows the figures
    And The publish dialog offers Publish
    When User publishes from the dialog
    Then The workflow 1 is at version 1 and Active

  Scenario: A workflow near the limit asks to publish anyway

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    And Gaia projects a near load for the workflow
    When User opens app/workflow/1
    And User opens the publish dialog
    Then The publish dialog shows a near verdict
    And The publish dialog offers Publish anyway
    When User publishes from the dialog
    Then The workflow 1 is at version 1 and Active
    And The publish dialog is closed

  Scenario: A workflow above the ceiling shows the advice and cannot be published

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    And Gaia projects a exceeds load for the workflow
    When User opens app/workflow/1
    And User opens the publish dialog
    Then The publish dialog shows a exceeds verdict
    And The publish dialog shows the advice
    And The publish dialog offers no publish button
    And The workflow 1 is at version 0 and Draft

  Scenario: A workflow with an unknown verdict can still be published

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    And Gaia projects a unknown load for the workflow
    When User opens app/workflow/1
    And User opens the publish dialog
    Then The publish dialog shows a unknown verdict
    And The publish dialog offers Publish
    When User publishes from the dialog
    Then The workflow 1 is at version 1 and Active

  Scenario: Saving the draft of an Active workflow keeps it active and marks the changes

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Active workflow Triage starts with an issue.created trigger
    And The workflow 1 is published as version 1
    When User opens app/workflow/1
    And User adds a end step from the palette
    And User saves the workflow
    Then The workflow 1 has the steps issue.created, end
    And The workflow 1 is at version 1 and Active
    And The unpublished changes marker is shown
    And Publish is enabled

  Scenario: A publish Gaia refuses shows its message

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    And Gaia refuses to publish with The issue.created step is not connected.
    When User opens app/workflow/1
    And User publishes the workflow
    Then The publish refusal shows The issue.created step is not connected.
    And The workflow 1 is at version 0 and Draft

  Scenario: A new workflow is created with its steps and opens on its page

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    When User opens app/workflow/create
    And User enters Escalate in the workflow name
    And User adds a issue.created step from the palette
    And User adds a end step from the palette
    And User connects the next port of the issue.created step to the end step
    And User saves the workflow
    Then The workflow Escalate is saved as a Draft
    And The workflow 1 has the steps issue.created, end
    And The workflow 1 has the connections issue.created next end
    And User is on the page of workflow 1

  Scenario: A new workflow is created as an integration flow and its kind is read-only afterwards

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    When User opens app/workflow/create
    And User enters Sync in the workflow name
    And User chooses Integration flow as the workflow type
    And User adds a issue.created step from the palette
    And User saves the workflow
    Then The workflow Sync has the kind integration_flow
    And The workflow type is read-only showing Integration flow

  Scenario: A new workflow is a business workflow unless another type is chosen

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    When User opens app/workflow/create
    And User enters Escalate in the workflow name
    And User adds a issue.created step from the palette
    And User saves the workflow
    Then The workflow Escalate has the kind business

  Scenario: A workflow without a name is not saved

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    When User opens app/workflow/create
    And User adds a issue.created step from the palette
    And User saves the workflow
    Then No workflow is saved

  Scenario: A step Gaia refuses is marked with its message and stays unsaved

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    And Gaia refuses new steps with config.conditions is required for filter.
    When User opens app/workflow/1
    And User adds a filter step from the palette
    And User saves the workflow
    Then The workflow 1 has the steps issue.created
    And The filter step shows the message config.conditions is required for filter.

  Scenario: A filter step is built from the trigger's fields and saved with its conditions

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    When User opens app/workflow/1
    And User adds a filter step from the palette
    And User adds the condition issue.status equals Done
    And User applies the step
    And User saves the workflow
    Then The filter step of workflow 1 has the config {"conditions":[{"field":"issue.status","operator":"equals","value":"Done"}]}

  Scenario: A run agent step picks its agent and fills its prompt from the event

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    And There is an agent named Agent Odysseus
    When User opens app/workflow/1
    And User adds a run_agent step from the palette
    And User picks Agent Odysseus as the agentId
    And User types Fix in the prompt setting
    And User inserts issue.subject into the prompt
    And User applies the step
    And User saves the workflow
    Then The run_agent step of workflow 1 has the config {"agentId":"1","prompt":"Fix {issue.subject}","session":"new","maxTurns":"80","claimTimeout":"15","timeout":"240"}

  Scenario: Picking an agent fills the run agent settings and keeps what the user typed

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    And There is an agent named Agent Odysseus
    And The agent Agent Odysseus takes 40 turns
    When User opens app/workflow/1
    And User adds a run_agent step from the palette
    And User picks Agent Odysseus as the agentId
    Then The maxTurns setting shows 40
    And The session setting shows new
    And The claimTimeout setting shows 15
    And The timeout setting shows 240
    And The model setting is empty
    When User types 20 in the maxTurns setting
    And User applies the step
    And User saves the workflow
    Then The run_agent step of workflow 1 has the config {"agentId":"1","session":"new","maxTurns":"20","claimTimeout":"15","timeout":"240"}

  Scenario: Switching agents refills the defaults and keeps the user's edits

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    And There is an agent named Agent Odysseus
    And The agent Agent Odysseus takes 40 turns
    And There is an agent named Agent Achilles
    And The agent Agent Achilles takes 60 turns
    When User opens app/workflow/1
    And User adds a run_agent step from the palette
    And User picks Agent Odysseus as the agentId
    And User types 5 in the timeout setting
    And User picks Agent Achilles as the agentId
    Then The maxTurns setting shows 60
    And The timeout setting shows 5

  Scenario: Each case of a switch becomes an output

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    When User opens app/workflow/1
    And User adds a switch step from the palette
    And User adds the case urgent
    Then The step shows the outputs urgent, default

  Scenario: A step's settings stay unapplied until Apply

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    When User opens app/workflow/1
    And User adds a notify step from the palette
    And User types Ping in the message setting
    And User saves the workflow
    Then The notify step of workflow 1 has the config {}

  Scenario: Switching to a version shows its old graph read-only and back to draft restores editing

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Active workflow Triage starts with an issue.created trigger
    And The workflow 1 is published as version 1
    And The workflow 1 has an end step in its draft
    When User opens app/workflow/1
    Then The canvas shows the steps issue.created, end
    And The editor can be edited
    When User picks the version 1 in the switcher
    Then The canvas shows the steps issue.created
    And The editor is read-only
    And The workflow URL has the version 1
    When User goes back to the draft from the banner
    Then The canvas shows the steps issue.created, end
    And The editor can be edited
    And The workflow URL has no version

  Scenario: A version opens from the URL

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Active workflow Triage starts with an issue.created trigger
    And The workflow 1 is published as version 1
    When User opens app/workflow/1?version=1
    Then The editor is read-only

  Scenario: A version that does not exist is dropped from the URL
    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Active workflow Triage starts with an issue.created trigger
    And The workflow 1 is published as version 1
    When User opens app/workflow/1?version=99
    Then The workflow URL has no version

  Scenario: The switcher lists the versions newest first

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Active workflow Triage starts with an issue.created trigger
    And The workflow 1 is published as version 1
    And The workflow 1 is published as version 2
    When User opens app/workflow/1
    Then The version switcher lists the versions 2, 1

  Scenario: Comparing the draft with the version before the active one lists the added step

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Active workflow Triage starts with an issue.created trigger
    And The workflow 1 is published as version 1
    And The workflow 1 has an end step in its draft
    And The workflow 1 is published as version 2
    When User opens app/workflow/1
    And User opens the compare dialog
    Then The comparison lists 1 added step

  Scenario: Comparing identical versions says there are no differences

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Active workflow Triage starts with an issue.created trigger
    And The workflow 1 is published as version 1
    When User opens app/workflow/1
    And User opens the compare dialog
    Then The comparison says there are no differences

  Scenario: A never-published workflow has no switcher

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    When User opens app/workflow/1
    Then The version switcher is hidden

  Scenario: A version list that fails to load disables the switcher

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Active workflow Triage starts with an issue.created trigger
    And Gaia fails to list the versions
    When User opens app/workflow/1
    Then The version switcher is disabled

  Scenario: The workflow settings are saved with the draft

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    When User opens app/workflow/1
    And User switches on triggers from other workflows
    And User enters 3 in the self-trigger limit
    And User saves the workflow
    Then The workflow 1 allows workflow triggers and has the limit 3

  Scenario: A delay step is added with its duration and saved

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    When User opens app/workflow/1
    And User adds a delay step from the palette
    And User types PT15M in the duration setting
    And User applies the step
    And User saves the workflow
    Then The delay step of workflow 1 has the config {"duration":"PT15M"}
    And The step shows the outputs done

  Scenario: A wait until step is added with its date and saved

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    When User opens app/workflow/1
    And User adds a wait_until step from the palette
    And User types {issue.endDate} in the until setting
    And User applies the step
    And User saves the workflow
    Then The wait_until step of workflow 1 has the config {"until":"{issue.endDate}"}

  Scenario: The timeout output of ask user exists only while a deadline is set

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    When User opens app/workflow/1
    And User adds a ask_user step from the palette
    Then The step shows the outputs replied, reassigned
    When User types P2D in the deadline setting
    Then The step shows the outputs replied, reassigned, timeout

  Scenario: The timeout output of a user task exists only for a deadline that times out

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    When User opens app/workflow/1
    And User adds a user_task step from the palette
    Then The step shows the outputs done
    When User types P2D in the deadline setting
    Then The step shows the outputs done, timeout
    When User picks reassign on the escalation switch
    Then The step shows the outputs done

  Scenario: A user task without a field is refused before it is applied

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    When User opens app/workflow/1
    And User adds a user_task step from the palette
    And User applies the step
    Then The formFields list shows the message Add at least one field

  Scenario: A duration in the wrong format is refused before it is applied

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    When User opens app/workflow/1
    And User adds a delay step from the palette
    And User types soon in the duration setting
    And User applies the step
    Then The duration setting shows the message Use a duration such as PT15M or P2D

  Scenario: A duration Gaia refuses is marked with its message and stays unsaved

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    And Gaia refuses new steps with config.duration must be at most 365 days.
    When User opens app/workflow/1
    And User adds a delay step from the palette
    And User types P400D in the duration setting
    And User applies the step
    And User saves the workflow
    Then The workflow 1 has the steps issue.created
    And The delay step shows the message config.duration must be at most 365 days.

  Scenario: A called trigger saves the inputs it declares

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    When User opens app/workflow/1
    And User adds a called step from the palette
    And User adds the called input issue
    And User applies the step
    And User saves the workflow
    Then The called step of workflow 1 has the config {"inputs":["issue"]}

  Scenario: A called input with a name that is not a word is refused

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    When User opens app/workflow/1
    And User adds a called step from the palette
    And User adds the called input bad-name
    And User applies the step
    Then The inputs list shows the message Use letters, digits and _, each name once

  Scenario: A sub-process asks for the inputs of the workflow it calls

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Active workflow Notify is called with the inputs issue, reason
    And The Draft workflow Triage starts with an issue.created trigger
    When User opens app/workflow/2
    And User adds a sub_process step from the palette
    Then The step shows the outputs done, failed
    When User picks Notify as the workflowId
    And User types {issue.id} in the issue input of the sub-process
    And User applies the step
    And User saves the workflow
    Then The sub_process step of workflow 2 has the config {"workflowId":"1","inputs":{"issue":"{issue.id}"}}

  Scenario: A loop over items asks for how many run at once only in the At once mode

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    When User opens app/workflow/1
    And User adds a loop_over step from the palette
    Then The step shows the outputs done, failed
    When User picks parallel on the mode switch
    And User types 3 in the maxParallel setting
    And User applies the step
    And User saves the workflow
    Then The loop_over step of workflow 1 has the config {"mode":"parallel","maxParallel":"3"}

  Scenario: An integration flow adds an inbound webhook trigger with a connection and an event type

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The integration_flow workflow Sync has a connection Main of the GitHub connector
    When User opens app/workflow/1
    Then The palette has the Integrations group
    When User adds a inbound_webhook step from the palette
    And User picks Main as the connection
    And User picks push as the eventType
    And User applies the step
    And User saves the workflow
    Then The inbound_webhook step of workflow 1 has the config {"connection":"Main","eventType":"push"}

  Scenario: A new step is pre-filled from the connector's default mappings

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The integration_flow workflow Sync has a webhook trigger for issue.created on the connection Main of the Jira connector
    When User opens app/workflow/1
    And User adds a create_issue step from the palette
    And User applies the step
    And User saves the workflow
    Then The create_issue step of workflow 1 has the config {"subject":"{{event.issue.fields.summary}}","description":"{{event.issue.key}}","priority":{"expr":{"map":"event.issue.key","cases":{"HIGH":"High"}}}}

  Scenario: Apply default mapping fills the empty fields of an existing step and keeps the set ones

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The integration_flow workflow Sync has a webhook trigger for issue.created on the connection Main of the Jira connector
    And The workflow Sync has a create_issue step with the subject Mine
    When User opens app/workflow/1
    And User selects the create_issue step
    And User applies the default mapping
    And User applies the step
    And User saves the workflow
    Then The create_issue step of workflow 1 has the config {"subject":"Mine","projectId":"1","description":"{{event.issue.key}}","priority":{"expr":{"map":"event.issue.key","cases":{"HIGH":"High"}}}}

  Scenario: A connector without default mappings has no Apply default mapping button

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The integration_flow workflow Sync has a connection Main of the GitHub connector
    When User opens app/workflow/1
    And User adds a create_issue step from the palette
    Then The step form has no Apply default mapping button

  Scenario: A condition picks a custom field the connection lists, by its title

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The integration_flow workflow Sync has a webhook trigger for issue.created on the connection Main of the Jira connector
    And The Jira connector lists the custom field Application at issue.fields.customfield_10042.value
    When User opens app/workflow/1
    And User adds a filter step from the palette
    And User adds the condition on the field titled Application equals Billing
    And User applies the step
    And User saves the workflow
    Then The filter step of workflow 1 has the config {"conditions":[{"field":"event.issue.fields.customfield_10042.value","operator":"equals","value":"Billing"}]}

  Scenario: A failed custom field list keeps the schema fields and shows the error at the trigger

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The integration_flow workflow Sync has a webhook trigger for issue.created on the connection Main of the Jira connector
    And The Jira connector lists the custom field Application at issue.fields.customfield_10042.value
    And The connection answers the next 1 custom field list requests with an error
    When User opens app/workflow/1
    And User selects the inbound_webhook step
    Then The trigger custom fields error is The connector refused the request
    When User adds a filter step from the palette
    And User adds the condition event.issue.key equals SUP-1
    And User applies the step
    And User saves the workflow
    Then The filter step of workflow 1 has the config {"conditions":[{"field":"event.issue.key","operator":"equals","value":"SUP-1"}]}

  Scenario: A custom field list that Gaia cannot read shows the read error, not a timeout

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The integration_flow workflow Sync has a webhook trigger for issue.created on the connection Main of the Jira connector
    And The Jira connector lists the custom field Application at issue.fields.customfield_10042.value
    And Gaia answers every custom field list read with the status 500
    When User opens app/workflow/1
    And User selects the inbound_webhook step
    Then The trigger custom fields error is Gaia could not read the custom field list:

  Scenario: A custom field list read that is refused with 403 fails at once

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The integration_flow workflow Sync has a webhook trigger for issue.created on the connection Main of the Jira connector
    And The Jira connector lists the custom field Application at issue.fields.customfield_10042.value
    And Gaia answers every custom field list read with the status 403
    When User opens app/workflow/1
    And User selects the inbound_webhook step
    Then The trigger custom fields error is The custom fields could not be loaded.

  Scenario: A new integration flow offers the connections of its workspace

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The workspace Team has a connection Main of the GitHub connector
    When User opens app/workflow/create?workspace=3f2c9a7e-5b1d-4e8a-9c46-1d7b2a8e4f10
    And User chooses Integration flow as the workflow type
    And User adds a inbound_webhook step from the palette
    And User picks Main as the connection

  Scenario: A business workflow has no Integrations group

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The Draft workflow Triage starts with an issue.created trigger
    When User opens app/workflow/1
    Then The palette has no Integrations group

  Scenario: An integration flow adds a connector action, wires its outcome ports and saves

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The integration_flow workflow Sync has a connection Main of the GitHub connector
    When User opens app/workflow/1
    Then The palette has the connector_action step in the Integrations group
    When User adds a connector_action step from the palette
    And User picks Main as the connection
    And User picks issue.create as the operation
    And User types Broken build as the fixed value of the title input
    Then The step shows the outputs done, created, duplicate
    When User applies the step
    And User adds a end step from the palette
    And User connects the created port of the connector_action step to the end step
    And User saves the workflow
    Then The connector_action step of workflow 1 has the config {"connection":"Main","operation":"issue.create","inputs":{"title":"Broken build"}}
    And The workflow 1 has the connections connector_action created end

  Scenario: A connector action fills its inputs from a field or a fixed value and reopens in the same modes

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The integration_flow workflow Sync has a connection Main of the Jira connector
    When User opens app/workflow/1
    And User adds a connector_action step from the palette
    And User picks Main as the connection
    And User picks create_issue as the operation
    Then The summary input is marked required
    When User applies the step
    Then The summary input shows the message Required
    When User switches the summary input to the field mode
    And User maps the summary input from the field issue.subject
    And User types Created by a flow as the fixed value of the description input
    And User applies the step
    And User saves the workflow
    Then The connector_action step of workflow 1 has the config {"connection":"Main","operation":"create_issue","inputs":{"summary":"{issue.subject}","description":"Created by a flow"}}
    When User selects the connector_action step
    Then The summary input is in the field mode
    And The description input is in the fixed mode

  Scenario: A connector action maps issue types to their values, saves the table and shows the rows again

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And There is a system issue type named Bug with the id 11
    And There is a system issue type named Task with the id 12
    And The integration_flow workflow Sync has a connection Main of the Jira connector
    When User opens app/workflow/1
    And User adds a connector_action step from the palette
    And User picks Main as the connection
    And User picks create_issue as the operation
    And User types Broken build as the fixed value of the summary input
    And User switches the description input to the map mode
    And User maps the description input from the source field issue.typeId
    And User adds the row 0 of the description map for the issue type Bug with the value 10004
    And User adds the row 1 of the description map for the issue type Task with the value 10002
    And User types 10001 as the default of the description map
    And User applies the step
    And User saves the workflow
    Then The connector_action step of workflow 1 has the config {"connection":"Main","operation":"create_issue","inputs":{"summary":"Broken build","description":{"expr":{"valueMap":[{"field":"issue.typeId"},{"11":"10004","12":"10002"},"10001"]}}}}
    When User selects the connector_action step
    Then The description input is in the map mode
    And The description map shows 2 rows

  Scenario: A connector action fills a fixed value and a value map from the connection's choices

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And There is a system issue type named Bug with the id 11
    And The integration_flow workflow Sync has a connection Main of the Jira connector with remote choices
    When User opens app/workflow/1
    And User adds a connector_action step from the palette
    And User picks Main as the connection
    And User picks create_issue as the operation
    Then The issuetype input asks to pick project first
    When User picks the choice Team project for the fixed value of the project input
    And User switches the issuetype input to the map mode
    And User maps the issuetype input from the source field issue.typeId
    And User adds the row 0 of the issuetype map for the issue type Bug with the choice Bug
    And User picks the choice Task as the default of the issuetype map
    And User applies the step
    And User saves the workflow
    Then The connector_action step of workflow 1 has the config {"connection":"Main","operation":"create_issue","inputs":{"project":"TEAM","issuetype":{"expr":{"valueMap":[{"field":"issue.typeId"},{"object":{"11":"10004"}},"10002"]}}}}

  Scenario: A connector action input is written as an expression and reopens in Expression mode

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The integration_flow workflow Sync has a connection Main of the GitHub connector
    When User opens app/workflow/1
    And User adds a connector_action step from the palette
    And User picks Main as the connection
    And User picks issue.create as the operation
    And User switches the title input to the expression mode
    And User writes a concat of the field issue.subject and the text ! in the title input
    And User applies the step
    And User saves the workflow
    Then The connector_action step of workflow 1 has the config {"connection":"Main","operation":"issue.create","inputs":{"title":{"expr":{"concat":[{"field":"issue.subject"},"!"]}}}}
    When User selects the connector_action step
    Then The title input is in the expression mode

  Scenario: A transform step computes two values that a later connector action input offers

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The integration_flow workflow Sync has a connection Main of the GitHub connector
    When User opens app/workflow/1
    And User adds a transform step from the palette
    And User adds the transform output x with the text one
    And User adds the transform output y with the text two
    And User applies the step
    And User saves the workflow
    Then The transform step of workflow 1 has the config {"outputs":{"x":{"expr":"one"},"y":{"expr":"two"}}}
    When User adds a connector_action step from the palette
    And User picks Main as the connection
    And User picks issue.create as the operation
    And User switches the title input to the field mode
    Then The title input offers the field vars.x

  Scenario: A transform step refuses a duplicate output name

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The integration_flow workflow Sync has a connection Main of the GitHub connector
    When User opens app/workflow/1
    And User adds a transform step from the palette
    And User adds the transform output x with the text one
    And User adds the transform output x with the text two
    And User applies the step
    Then The outputs show the error each name once

  Scenario: A transform step refuses an output name that is not a name

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The integration_flow workflow Sync has a connection Main of the GitHub connector
    When User opens app/workflow/1
    And User adds a transform step from the palette
    And User adds the transform output a.b with the text one
    And User applies the step
    Then The outputs show the error digit

  Scenario: A value map is edited as an expression and stays in Expression mode

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And There is a system issue type named Bug with the id 11
    And The integration_flow workflow Sync has a connection Main of the Jira connector with remote choices
    When User opens app/workflow/1
    And User adds a connector_action step from the palette
    And User picks Main as the connection
    And User picks create_issue as the operation
    And User picks the choice Team project for the fixed value of the project input
    And User switches the issuetype input to the map mode
    And User maps the issuetype input from the source field issue.typeId
    And User edits the issuetype input as an expression
    Then The issuetype input is in the expression mode

  Scenario: A refusal of an expression input is shown on that input

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The integration_flow workflow Sync has a connection Main of the GitHub connector
    And Gaia refuses new steps with config.inputs.title.expr.concat[0]: field issue.subject is not in the payload
    When User opens app/workflow/1
    And User adds a connector_action step from the palette
    And User picks Main as the connection
    And User picks issue.create as the operation
    And User switches the title input to the expression mode
    And User writes a concat of the field issue.subject and the text ! in the title input
    And User applies the step
    And User saves the workflow
    Then The title input shows the message config.inputs.title.expr.concat[0]: field issue.subject is not in the payload

  Scenario: A failed load of the choices shows the error and loads them on retry

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The integration_flow workflow Sync has a connection Main of the Jira connector with remote choices
    And The connection answers the next 1 option list requests with an error
    When User opens app/workflow/1
    And User adds a connector_action step from the palette
    And User picks Main as the connection
    And User picks create_issue as the operation
    Then The project input shows the error The connector refused the request
    When User retries the choices of the project input
    And User picks the choice Operations for the fixed value of the project input
    And User applies the step
    And User saves the workflow
    Then The connector_action step of workflow 1 has the config {"connection":"Main","operation":"create_issue","inputs":{"project":"OPS"}}

  Scenario: Changing the operation removes the outcome ports it no longer has

    Given There is no pre-existing data
    And default scenario is loaded
    And User_1 is logged in
    And The integration_flow workflow Sync has a connection Main of the GitHub connector
    When User opens app/workflow/1
    And User adds a connector_action step from the palette
    And User picks Main as the connection
    And User picks issue.create as the operation
    And User types Broken build as the fixed value of the title input
    And User applies the step
    And User adds a end step from the palette
    And User connects the duplicate port of the connector_action step to the end step
    And User selects the connector_action step
    And User picks issue.get as the operation
    And User types 7 as the fixed value of the number input
    Then The step shows the outputs done
    When User applies the step
    And User saves the workflow
    Then The workflow 1 has no connections
