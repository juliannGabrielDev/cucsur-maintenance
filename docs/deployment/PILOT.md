# Server request and rehearsal

During week one ask campus IT about supported OS, DNS, TLS, SMTP if required, outbound push access, storage quotas, backup ownership and maintenance windows. Identify the service owner and incident contact.

Rehearse a staging deployment with separate secrets. Place the web and API behind HTTPS with WebSocket support. Keep PostgreSQL private. Persist uploads across releases. Run migrations once and verify login, both report paths and evidence retrieval.

Measure idle and peak CPU, RAM, request latency, concurrent sessions, database growth and typical attachment bytes. Estimate storage from reports per month × attachments per report × average bytes × retention months plus database and backup capacity. Attach measurements and assumptions to the request.

Back up PostgreSQL and media at a consistent point. Restore into an isolated environment, compare counts and retrieve sample files. Record recovery duration and data loss window. Keep the prior application artifact and document migration compatibility before rollback. Require manual approval for production deployment.
