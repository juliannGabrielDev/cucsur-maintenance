# Server request and rehearsal

During week one ask campus IT about supported OS, DNS, TLS, SMTP if required, outbound push access, storage quotas, backup ownership and maintenance windows. Identify the service owner and incident contact.

Rehearse a staging deployment with separate secrets. Place the web and API behind HTTPS with WebSocket support. Keep PostgreSQL private. Coordinate the API and client release for the managed evidence contract. Run migrations once and verify login, both report paths and authorized evidence retrieval. Preserve any legacy development media separately.

Measure idle and peak CPU, RAM, request latency, concurrent sessions, database growth and typical attachment bytes. Estimate storage from reports per month × attachments per report × average bytes × retention months plus database and backup capacity. Attach measurements and assumptions to the request.

Back up PostgreSQL, which includes managed evidence bytes. Restore into an isolated environment, compare counts and retrieve sample files through the authorized API. Record recovery duration and data loss window. Keep the prior application artifact and document migration compatibility before rollback. Require manual approval for production deployment.
