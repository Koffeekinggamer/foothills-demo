/** Podium Webchat script URL. No auto-open parameter. The page loads this only after a text tap. */

export function podiumWidgetSrc(token) {
  return `https://connect.podium.com/widget.js#API_TOKEN=${token}`;
}
