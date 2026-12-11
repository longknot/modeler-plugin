# Modeler plugin privacy policy

Last updated: 11 December 2026

Publisher: Mattias Andersson

Publication status: repository draft. Confirm that the contact repository and
the published policy are publicly accessible before marketplace submission.

## Scope

This policy describes the Modeler skills-only plugin and the unmodified browser
viewer templates distributed with it. The plugin supplies modeling instructions,
examples and HTML templates. It does not operate an MCP server, require a Modeler
account, or provide a publisher-operated backend for processing your models.

An AI platform may generate or modify a viewer in response to your instructions.
Additional integrations or behavior added to that generated application are
outside the scope of the supplied templates and should be reviewed separately.

## Model source and browser processing

The supplied viewers compile MDG model source, render geometry, and run animation
in your browser or the AI platform's embedded browser environment. The templates
do not upload model source, geometry, exported files or interaction history to
the publisher or to jsDelivr. Model data is used to compile, display and export
the model you request.

The templates contain no analytics, advertising, tracking pixels or publisher
telemetry endpoint. They do not read or write cookies, localStorage,
sessionStorage or IndexedDB to persist model source or user identifiers.

## External library requests

The viewers load the version-pinned Modeler JavaScript library from
`cdn.jsdelivr.net`. When WebGPU is available or selected, they also request the
renderer module and its dependent JavaScript chunks from that CDN. These
requests are needed to load the modeling and rendering code.

The CDN and its delivery infrastructure receive ordinary network request
metadata, such as the requesting IP address, requested resource and HTTP
headers. Headers may include browser information and a referrer, depending on
the host and browser settings. This does not mean that model source is included
in those library requests. Infrastructure providers may process request logs
under their own policies; the plugin publisher does not control their logging
or retention. See [jsDelivr's privacy policy](https://www.jsdelivr.com/terms/privacy-policy).

## AI platforms, repository hosting and optional links

Prompts, conversations, attached files, generated HTML and model source shared
with ChatGPT, Claude or another host are processed by that platform under its
own policies and your account or organization settings. Browser-local rendering
does not make your conversation or generated files private from the host.
Platform storage, synchronization, retention and deletion are outside the
plugin publisher's control. See the [OpenAI privacy policy](https://openai.com/policies/privacy-policy/)
or [Anthropic privacy policy](https://www.anthropic.com/legal/privacy), as applicable.

Accessing the repository or this policy through GitHub also involves GitHub's
hosting service. See the [GitHub privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement).

The optional Open playground link opens `https://modeler.longknot.com/`. The
supplied templates do not automatically include your model in that link or
transfer it to the playground. Visiting that website creates a separate web
request; this policy does not describe that website's data handling. Sharing,
publishing or sending a file through host-platform features is likewise a
separate action governed by that service.

## Downloads, retention and your controls

MDG, STL and PNG export actions create files through the browser's download
mechanism. The supplied viewers do not upload these files. Your browser, device,
AI platform or configured file-sync service may retain or synchronize them.

The plugin publisher maintains no model or conversation database through this
plugin. Viewer state is held in page memory for the active page; the templates
dispose viewer resources when the page is left. Saved HTML can contain embedded
model source, and downloaded files remain until you delete them. The browser
may also cache library files according to its own settings.

You can close the viewer, remove downloaded or saved files, clear browser data,
and use the host platform's conversation and file deletion controls. To avoid
CDN requests, do not open a viewer that references the hosted library, or adapt
it to load a trusted local copy where the host permits this. Disabling the
plugin does not itself delete existing conversations, saved viewers or files.

If you choose to contact the publisher through GitHub, the publisher and GitHub
can receive your account name, message and any files you include. This
information is used to respond to your inquiry. Public issues and comments are
visible to others and remain available until removed through GitHub's available
controls, subject to GitHub's own retention and backup policies. Do not post
sensitive model content, personal details or credentials in a public issue.

## Privacy questions and policy changes

The publisher responsible for this plugin is Mattias Andersson. For privacy
questions, use the contact or support options available in the
[Modeler plugin repository](https://github.com/longknot/modeler-plugin).
If you need to discuss private information, request a private contact method
without posting that information publicly.

Changes to the plugin's data practices will be reflected in this document with
an updated date. Consult the policy version applicable to the plugin and viewer
you use.
