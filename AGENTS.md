# Modeler plugin

This independent repository owns the plugin manifest, skill, references and viewer.
Its approved requirements are in spec/; local PLG IDs are distinct from engine
requirements. Modeler engine behavior is defined by the library specifications.
Amend the local spec before changing behavior and keep tagged checks current.
Run npm run check; use npm run test:browser with the documented external test
prerequisites for viewer changes. Keep the distributable skill self-contained.
Do not claim plugin installation, publication or ChatGPT preview compatibility
from local browser tests. Never embed credentials or silently change the library
version used by a released viewer.
