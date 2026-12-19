// Fictional assessment data. Keys are permanent identities, independent of copy and ordering.
export const scenarios = [
  {
    key: 'database-timeout', ageHours: 0.5, status: 'Open', severity: 'Critical',
    title: 'Production database connections time out', service: 'Orders API',
    description: 'Order submissions are timing out while opening connections to the primary database. Requests that reuse an established connection still complete.'
  },
  {
    key: 'payment-502', ageHours: 1, status: 'Open', severity: 'High',
    title: 'Payment gateway returns HTTP 502 during authorization', service: 'Checkout',
    description: 'The gateway is rejecting a subset of card authorization requests before they reach the processor. Checkout retains the cart but cannot confirm the payment.'
  },
  {
    key: 'email-delay', ageHours: 3, status: 'Open', severity: 'Medium',
    title: 'Transactional email delivery falls behind', service: 'Mail dispatcher',
    description: 'Order receipts are arriving more than twenty minutes after purchase. Delivery logs show messages waiting in the outbound queue before the first send attempt.'
  },
  {
    key: 'image-rollout', ageHours: 5, status: 'Open', severity: 'Medium',
    title: 'Container image pull blocks catalog rollout', service: 'Catalog API',
    description: 'New replicas cannot pull the release image from the regional registry. Existing replicas continue to serve traffic while the rollout is paused.'
  },
  {
    key: 'asset-loading', ageHours: 9, status: 'Open', severity: 'Low',
    title: 'Reports page fails to load a JavaScript chunk', service: 'Admin console',
    description: 'Long-lived browser sessions request an asset removed during the last release. Reloading the page retrieves a current manifest and restores the reports view.'
  },
  {
    key: 'auth-refresh', ageHours: 2, status: 'Investigating', severity: 'Critical',
    title: 'Token refresh fails across regional identity replicas', service: 'Identity gateway',
    description: 'Active sessions are being redirected to sign-in when access tokens expire. The team is comparing signing key versions across replicas after a key rotation.'
  },
  {
    key: 'crash-loop', ageHours: 7, status: 'Investigating', severity: 'High',
    title: 'Kubernetes pods enter CrashLoopBackOff', service: 'Inventory sync',
    description: 'Inventory consumers exit during startup after the latest configuration rollout. Pod events show repeated restarts before readiness checks complete.'
  },
  {
    key: 'replica-lag', ageHours: 14, status: 'Investigating', severity: 'High',
    title: 'Read replica falls behind the primary', service: 'Orders database',
    description: 'Recent order changes take several minutes to appear in customer history. Replay lag returned during the next import window after an initial recovery.',
    prior: 'Paused the bulk import and verified that the replica replay position caught up with the primary.'
  },
  {
    key: 'pipeline', ageHours: 27, status: 'Investigating', severity: 'Medium',
    title: 'Deployment pipeline stalls during artifact promotion', service: 'Release automation',
    description: 'Build and test jobs complete but promotion to staging repeatedly times out. Engineers are comparing runner network routes with those used by successful releases.'
  },
  {
    key: 'logs', ageHours: 42, status: 'Investigating', severity: 'Low',
    title: 'Application logs arrive late in the search index', service: 'Log ingestion',
    description: 'Trace identifiers appear in application logs before they become searchable. Collector buffers are growing on two nodes while local log files remain available.'
  },
  {
    key: 'redis-memory', ageHours: 19, status: 'Monitoring', severity: 'High',
    title: 'Redis memory exhaustion increases cache evictions', service: 'Session cache',
    description: 'A surge in large session entries pushed the cache against its memory limit. Operators reduced entry lifetimes and are watching eviction rates through peak traffic.'
  },
  {
    key: 'latency', ageHours: 35, status: 'Monitoring', severity: 'Medium',
    title: 'Search API response latency exceeds request budget', service: 'Product search',
    description: 'Broad catalog queries spent most of their time computing optional facets. A query limit is in place while engineers compare tail latency across tenants.'
  },
  {
    key: 'workers', ageHours: 53, status: 'Monitoring', severity: 'Medium',
    title: 'Background worker queue grows during batch exports', service: 'Export workers',
    description: 'Large exports delayed small jobs again after scheduled reports resumed. Dedicated worker capacity now isolates interactive requests while the backlog drains.',
    prior: 'Scaled the shared worker pool and confirmed that all queued export requests completed.'
  },
  {
    key: 'cpu', ageHours: 76, status: 'Monitoring', severity: 'Low',
    title: 'CPU utilization spikes during thumbnail generation', service: 'Media processor',
    description: 'Concurrent image conversions saturated one worker group during uploads. A concurrency cap is in place and operators are observing the next processing cycle.'
  },
  {
    key: 'dns', ageHours: 104, status: 'Resolved', severity: 'Critical',
    title: 'Internal DNS resolution fails for service discovery', service: 'Cluster DNS',
    description: 'Application pods could not resolve internal service names after a network policy rollout. Requests to cached addresses continued until their DNS entries expired.',
    resolution: 'Restored DNS egress for both UDP and TCP and verified fresh lookups from every application namespace.'
  },
  {
    key: 'balancer', ageHours: 158, status: 'Resolved', severity: 'High',
    title: 'Load balancer removes healthy targets from rotation', service: 'Edge ingress',
    description: 'Health probes returned redirects after a routing change. The load balancer marked targets unhealthy even though application requests still succeeded locally.',
    resolution: 'Moved probes to the dedicated readiness path and confirmed healthy targets in each availability zone.'
  },
  {
    key: 'backup', ageHours: 215, status: 'Resolved', severity: 'Medium',
    title: 'Scheduled database backup fails during upload', service: 'Backup scheduler',
    description: 'The nightly snapshot completed locally but the archive transfer stopped before verification. The previous verified backup remained available.',
    resolution: 'Renewed the backup role binding, reran the job and validated the archive with an isolated restore.'
  },
  {
    key: 'cdn', ageHours: 282, status: 'Resolved', severity: 'Low',
    title: 'CDN invalidation leaves stale documentation pages', service: 'Documentation CDN',
    description: 'Several edge locations continued serving earlier documentation after publication. The invalidation job omitted localized paths from its request.',
    resolution: 'Included localized routes in the purge manifest and checked response versions at multiple edge locations.'
  },
  {
    key: 'pool', ageHours: 346, status: 'Resolved', severity: 'Critical',
    title: 'Database connection pool exhaustion blocks checkout', service: 'Checkout',
    description: 'Checkout requests queued behind idle database transactions during a promotion. Timed-out requests retained connections until the transaction deadline.',
    resolution: 'Fixed connection cleanup on cancellation and replayed peak traffic with stable pool occupancy.'
  },
  {
    key: 'storage', ageHours: 410, status: 'Resolved', severity: 'High',
    title: 'Cloud storage denies invoice downloads', service: 'Invoice archive',
    description: 'Signed download links returned access denied for newly archived invoices. A storage policy change omitted the current invoice prefix.',
    resolution: 'Restored read access for the invoice role on the required prefix and verified signed downloads and tenant isolation.'
  },
  {
    key: 'rate-limit', ageHours: 483, status: 'Resolved', severity: 'Medium',
    title: 'Shipping API quota exhausted by repeated lookups', service: 'Shipping quotes',
    description: 'Address edits generated duplicate carrier requests and exhausted the shared request allowance. Customers saw delayed delivery estimates during checkout.',
    resolution: 'Coalesced identical lookups and applied retry backoff. Confirmed normal quota use after the next reset.'
  },
  {
    key: 'packet-loss', ageHours: 552, status: 'Resolved', severity: 'High',
    title: 'Intermittent packet loss interrupts regional transfers', service: 'Regional network',
    description: 'Cross-zone file transfers repeatedly stalled while local transfers completed. Interface counters showed dropped packets on one transit link.',
    resolution: 'Rerouted traffic around the degraded link and verified sustained transfers without retransmission spikes.'
  },
  {
    key: 'certificate', ageHours: 633, status: 'Resolved', severity: 'Medium',
    title: 'TLS certificate renewal fails domain validation', service: 'Certificate automation',
    description: 'Automated renewal failed before the existing certificate expired. The validation record was written to an obsolete DNS zone.',
    resolution: 'Updated the zone reference, completed the renewal and checked the certificate chain served by the ingress.'
  },
  {
    key: 'notification', ageHours: 711, status: 'Resolved', severity: 'Low',
    title: 'Notification service times out on digest delivery', service: 'Team notifications',
    description: 'Weekly digest requests exceeded the provider timeout for large teams. Individual messages continued to arrive on schedule.',
    resolution: 'Split digests into bounded batches and confirmed successful delivery without duplicate messages.'
  }
]
