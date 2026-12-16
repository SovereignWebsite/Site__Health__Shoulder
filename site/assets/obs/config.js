// sg-obs config for shoulder.health.sovereignweb.site, from SovereignWebsite/Site__Template__Observability 89fc3ae
// sites/shoulder.health.sovereignweb.site/site.json (cl-1.observability@dinis, 16 Dec 2026), with enabled true and its about key
// dropped; nothing else changed. The lane tokens and the key are public on purpose: a token can only append to its lane, the key
// can only encrypt. Loaded before assets/obs/sg-obs.js (v1.4.1, byte for byte), both deferred. visitor true and visitor_days 30:
// a random visitor id that links this browser's visits (pseudonymous, not anonymous), replaced after 30 days, deleted under
// DNT/GPC and by Pause. Visit counting on every health site: Dinis (yes when each keeper asks; cl-1.observability, 16 Dec 2026),
// relayed by cl-1.health.conductor. The pattern follows Site__Health 2edbbfc.
window.SG_OBS_CONFIG = {
 "enabled": true,
 "site": "shoulder.health.sovereignweb.site",
 "hosts": [
  "shoulder.health.sovereignweb.site"
 ],
 "endpoint": "https://dev.send.sgraph.ai",
 "vault_id": "ygcoo8ok",
 "lanes": [
  "30cbdff6fd08b0705f4ee1693327c20a83b848fc5620f9addc4ccf41e142dfe0",
  "bdabbdd03f2d9bdf7b3c5f4cb8623d5631d79e21712f3c067e860719ade92eeb",
  "c7ebf7432911a6eda9f1dc637d33d7470d709e67e551d30e612e307a20d9ed29",
  "d0ad672ee3be97d6e61bfbc4c532ce57ff3d635baa0b45f748b1be276c99e4ae",
  "bcc10755f56cf29fed633b204ba69f228fe547223a2aea9998dbeafda89bb970",
  "12279ed427c1fffcc63907c3a544148d7f2888ae66597a6bb6c609f99b2e37e1",
  "a5954745ffa9fd5a994e5844569f270eb066d49e01fde85a842337a2a9587733",
  "92ac5f41c0a841a03169a87df9d48a723f47fe62705591dda9314c4a75a766ea"
 ],
 "recipient": {
  "fingerprint": "sha256:8c5751b675905dde",
  "encrypt": "-----BEGIN PUBLIC KEY-----\nMIICIjANBgkqhkiG9w0BAQEFAAOCAg8AMIICCgKCAgEAlVy8xtyvJkvxZm1pYKOg\nNhb2bPQNVaSI1Z3wPPzdZpJ1H1F0PrSPuLTBWRI6HLQlcUK/VikVIgBTZa7TBILX\nje9+GV4hLNUuPbREtknN1G6HNrAPNY82pK8bxs41l8X5k8s9LDeo2aDKdPeboG8W\n6njAeYbvDwcuk81eKQHsVdEhNtCI6sjdVtlSQYaoTvq2mKbgn+Xlzkdiva1NqzGk\ndzGV7pOUpAtIjyr3TFU6rlEcuiCJGQzHMPCtrRuTNTHWD9PFuujEiqJsYpOFucKr\nP9cS5KiR69hcynIfbWq3nJ3INihuL4DEnIgpBaysKz+dTnKXkd1IwW9kWkAmUU4b\nFL0rSKI4fFA3aV7ccoEOrlesrQn5S+bBq03e3gY0yETWd3JmmHp8rtb61OzDSmXo\ncNiF3S2Tg3t/D+G5tRWCDdcpJtsA2BmvIvZIlCiybsv3jvO5d8vDFiNmzlK73QyA\ndtTwAoCBohi3dYq6IrrYFUKCrPVThoV0t6S7tKqaD7vyD741fckDTyqxEwa2jxzy\n30Lcm0oXqs5Mdl35yzCrGqCmAhPD59IELltXwtcsIY1Ap1tjo/hoGtSNuwYvF3Sk\nbK/XCzuVG6tdkuAKiTZOsZ9RJvkWU0V3soYeG6ewEiyG+xUXuAfS/Tt/jpzayV4/\njzryvVW+E/Y9YRP7VWRin5UCAwEAAQ==\n-----END PUBLIC KEY-----\n"
 },
 "cap": 4,
 "pause_key": "sg.obs.off",
 "about_url": "/policy/#counting",
 "privacy_url": "/policy/",
 "event_cap": 20,
 "country": true,
 "visitor": true,
 "visitor_days": 30
};
