# Community

Published problems have public threaded discussions. Signed-in members can create discussions, comment, reply to a visible comment within the same thread, like, save and report. Like and save operations use desired-state writes and unique keys so retries do not double count. Reports are unique for each reporter and thread. Lists support newest, popular and saved views with server-side pagination.

The renderer uses React Markdown's safe URL handling and disables embedded HTML. Official editorials contain Markdown and optional language-specific code held separately from the problem's private reference solutions. Only administrators can publish them. Contest workspaces omit editorials until participants can no longer submit contest solutions.

First, tenth and thirtieth distinct accepted problems unlock achievements in the verdict transaction. The dashboard and public profile read the earned records from PostgreSQL. Likes, submissions and posts are rate limited independently with Redis.
