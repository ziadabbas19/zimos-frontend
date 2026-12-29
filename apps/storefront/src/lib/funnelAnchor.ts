/**
 * The id of a funnel step's action island. The step page hands the renderer
 * `/f/<funnel>/<session>#<this>` as the funnel's next href, so "order now" on
 * the merchant's page scrolls to the real Continue / order form / offer.
 *
 * In a file of its own, away from the island: the step page is a server
 * component, and a plain value imported from a "use client" file reaches the
 * server as a reference that throws, not as the string.
 */
export const FUNNEL_ACTIONS_ID = "funnel-actions";
