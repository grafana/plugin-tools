---
id: publish-a-plugin
title: Publish or update a plugin
sidebar_position: 4
description: How to package and share your Grafana plugin.
keywords:
  - grafana
  - plugins
  - plugin
  - publish plugin
  - update plugin
  - provision
---

import submissionForm from '@site/static/img/plugins-submission-create.png';
import submissionTesting from '@site/static/img/plugins-submission-testing.png';

# Publish or update a plugin

You've just built your plugin and now you want to share it with the world!

Publishing your plugin to the [Grafana plugin catalog](https://grafana.com/plugins) makes it easily discoverable by millions of Grafana users. Read on to learn how to manage the lifecycle of a plugin in the catalog, from publishing and updating to potentially deprecating. The Grafana plugin catalog is free of charge.

:::note

You can also **distribute your plugins through the Grafana Marketplace** and earn revenue from the extensions you build for Grafana. The Grafana Marketplace is a paid label inside the Grafana plugin catalog open to all contributors. For more details refer to [Monetize your plugin](#monetize-your-plugin).

:::

## Before you begin

- [Review our guidelines](https://grafana.com/legal/plugins/#plugin-publishing-and-signing-criteria) - Learn about the Grafana Labs criteria for publishing and signing plugins.
- [Review our publishing best practices](../publish-a-plugin/publishing-best-practices.md) - Ensure your plugin is in the best state it can be before submitting it for review.
- [Package a plugin](./package-a-plugin.md) - Build the plugin and get it ready to share in the form of a ZIP archive.
- Refer to [plugin-examples](https://github.com/grafana/grafana-plugin-examples) to review best practices for building your plugin.

**To speed up the time it takes to review your plugin:**

- Check that your plugin is ready for review using the [plugin validator](https://github.com/grafana/plugin-validator).
- Provide sample dashboards and test data with your repository so that the plugin's functionality can be verified. Use the [provisioning](./provide-test-environment.md) process provided to simplify this step.

## Publish your plugin

Follow these steps to publish your plugin for the first time.

1. [Sign in](https://grafana.com/auth/sign-in) to your Grafana Cloud account. Note that you need to be an administrator for the Grafana Cloud organization being used to publish the plugin.
1. In the left menu, under Org Settings, click **My Plugins**.
1. Click **Submit New Plugin**. The Create Plugin Submission form opens.

   <img src={submissionForm} alt="Create Plugin Submission form showing the listing options and the Plugin package and source section." width="600" />

1. Under **How do you want to list your plugin?**, select one of the following:
   - **Public (free):** List your plugin in the public Grafana plugin catalog.
   - **Marketplace (paid):** Sell your plugin to Grafana Cloud customers through the Grafana Marketplace. Your organization needs to be approved as a vendor first. If it isn't, the form asks you for your plugin name and some information about your plugin and company, and the Grafana team gets in touch. Refer to [Monetize your plugin](#monetize-your-plugin).
   - **Private Cloud:** Sign your plugin for your organization only. It's not listed in the catalog, and only your own Grafana Cloud instances can install it. Each plugin ID needs approval. Enter the plugin ID from your `plugin.json` file, for example `acme-sales-datasource`, and click **Check approval**. If the plugin ID isn't approved yet, tell us about your plugin and how your organization plans to use it, and click **Submit Interest**. The Grafana team replies by email with next steps.

1. Under **Plugin package and source**, enter:
   - **Plugin (zip file):** Select **Paste a URL** and enter an `https://` URL that points to the ZIP archive of your packaged plugin, or select **Upload file** to upload the ZIP archive, up to 200 MB. Marketplace submissions only accept uploads.
   - **MD5 or SHA1:** Only required if you paste a URL. Enter the MD5 or SHA1 checksum of the plugin ZIP archive, or a URL that points to a file containing the checksum, for example `https://example.com/plugin.zip.sha1`. If you upload the archive, the SHA1 checksum is calculated for you.
   - **Source code:** Select **Paste a URL** and enter the URL of a public Git repository at the exact tag, branch, or commit for this submission. GitHub Releases pages aren't accepted. Alternatively, select **Upload file** and upload a ZIP archive of your source code, up to 200 MB, without the `dist` and `node_modules` directories. Marketplace submissions only accept uploads. Grafana Labs uses the source code to verify your plugin.

1. Optionally, you can provide **Testing and review details**.

   <img src={submissionTesting} alt="Testing and review details section of the Create Plugin Submission form." width="600" />

   - **Testing guidance:** How to install, configure, and test your plugin. Include setup steps, how to use the main features, and any test credentials or sandbox links.
   - **Provisioning provided for test environment:** Select **Yes** if you have [configured provisioning](./provide-test-environment.md). If you've done this, rest assured it will be identified during the review, and no additional action is needed on your part.
   - **Are you affiliated with the project/product the plugin integrates with?** Select **Yes** if you work for a company who provides or supports the project or service related to the plugin.
   - **Does the plugin integrate with a commercial product?** Select **Yes** if the plugin integrates with a commercial (charged for) service.
   - **If so, is an open source version available of that product?** Only appears if you answered **Yes** to the previous question.

     Your answers to the affiliation and commercial product questions help us determine the [signature level](https://grafana.com/legal/plugins/#what-are-the-different-classifications-of-plugins) for your plugin.

1. Click **Submit**.

If you need help with your submission, contact [integrations+submission-support@grafana.com](mailto:integrations+submission-support@grafana.com).

### Plugin submission review

:::caution

The Grafana Plugins team studies each plugin submission individually and approves any given plugin on a case-by-case basis.

The review process is thorough. Approval of a previous version, following [best practices](../publish-a-plugin/publishing-best-practices.md) or [providing testing information](../publish-a-plugin/provide-test-environment.md) doesn't guarantee the approval of a submitted plugin.

:::

After you submit your plugin:

1. The Grafana Plugins team runs an automated validation to make sure it adheres to the Grafana guidelines.
1. Upon the validation, your submission is placed in a review queue.
1. A plugin reviewer performs a manual inspection that consists of:
   - **Code review**: For quality and security purposes, we review the source code for the plugin.
   - **Tests**: We install your plugin on one of our Grafana instances to test it for basic use.
     - We may ask you to assist us in configuring a test environment for your plugin.
     - We'll use this test environment whenever you submit a plugin update.

## Update your plugin

To update a published plugin:

1. [Sign in](https://grafana.com/auth/sign-in) to your Grafana Cloud account and go to **My Plugins**.
1. Click **Update Plugin** next to the plugin you want to update.
1. Fill in the form as described in [Publish your plugin](#publish-your-plugin). You don't need to choose a listing type or answer the affiliation and commercial product questions again.
1. Click **Submit**.

If an update for that plugin is already in review, **My Plugins** shows **Edit Pending Update** instead of **Update Plugin**. Edit the pending update rather than creating a new submission.

All plugin submissions, new or updates, go through the same automated and rigorous manual review process. The Grafana Plugins team may ask you to fix issues present in previous versions.

## Monetize your plugin

The Grafana Marketplace provides an optional path for plugin developers, independent software vendors, and partners to sell and distribute commercial plugins through the Grafana plugin catalog, subject to the approval and discretion of Grafana Labs.

Marketplace plugins are published in the Grafana Catalog with a `Marketplace` label, and can be proprietary. Paid Marketplace plugins can help you fund ongoing development, maintenance, updates, and support.

For more background, refer to the [Grafana Labs Opens the Grafana Marketplace](https://grafana.com/press/2026/10/20/marketplace-ga/) press release.

:::note

Marketplace submissions follow a separate review process from free plugins. If you have any questions or wish to submit a monetizable plugin, contact the Grafana Marketplace team at [plugins-marketplace@grafana.com](mailto:plugins-marketplace@grafana.com).

:::

## Deprecate a plugin

If a plugin is no longer relevant or is unable to be maintained, plugin developers can request that the plugin be deprecated and removed from the catalog. Similarly, Grafana Labs may deprecate and delist a plugin as part of curating the catalog and ensuring plugins meet our standards for security, quality and compatibility.

For more information on plugin deprecation and how to request your plugin to be deprecated, refer to the Grafana Labs [Plugin Deprecation Policy](https://grafana.com/legal/plugin-deprecation/).
