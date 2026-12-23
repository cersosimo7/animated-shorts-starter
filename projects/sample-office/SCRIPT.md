# Sample: a planner and two helpers (neutral demo topic)
Reference script for the `Office` scene. For your own topic, Claude rewrites this (same 9 beats work for most explainers).

1. Our assistant can't book travel. Or order catering. Or reserve rooms.
2. So how do you add real logic? You build a helper, and hand it to the planner as a tool.
3. Here's the example. A project manager says: prep me for the Lisbon offsite.
4. The planner loads one plan, and that plan calls two helpers. Budget Desk scores the cost risk. Schedule Desk lists the open tasks, and assigns an owner.
5. Both answers come back as one brief: a high risk score of ninety five, and the task that still has no executive owner.
6. The planner only orchestrates. The rules live in the helpers. So when Finance changes how approvals work, the planner doesn't change.
7. Three rules for good helpers. Give each one a single job, and describe it precisely, because the planner routes by the description alone. Ask before you write: confirm every action that changes data. And keep handoffs fast, because the planner times out after ninety seconds.
8. Then publish the plan, and your team adds it from the catalog with one toggle.
9. Planners orchestrate. Helpers do the work. So which step of your plans should become a helper first?
