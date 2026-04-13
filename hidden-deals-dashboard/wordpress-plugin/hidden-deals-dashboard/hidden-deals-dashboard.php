<?php
/**
 * Plugin Name: Hidden Deals Dashboard
 * Description: A custom WordPress admin dashboard that embeds a React app to display hidden property deals.
 * Version: 1.0.0
 * Author: Mohammed Amin
 */

if (!defined('ABSPATH')) {
    exit;
}

class HiddenDealsDashboardPlugin {
    public function __construct() {
        add_action('admin_menu', [$this, 'register_admin_menu']);
        add_action('admin_enqueue_scripts', [$this, 'enqueue_admin_assets']);
    }

    public function register_admin_menu() {
        add_menu_page(
            'Hidden Deals',
            'Hidden Deals',
            'manage_options',
            'hidden-deals-dashboard',
            [$this, 'render_admin_page'],
            'dashicons-building',
            25
        );
    }

    public function render_admin_page() {
        echo '<div class="wrap">';
        echo '<h1>Hidden Deals</h1>';
        echo '<div id="hidden-deals-admin-root"></div>';
        echo '</div>';
    }

    public function enqueue_admin_assets($hook) {
        if ($hook !== 'toplevel_page_hidden-deals-dashboard') {
            return;
        }

        $plugin_url = plugin_dir_url(__FILE__);
        $plugin_path = plugin_dir_path(__FILE__);

        $script_path = $plugin_path . 'build/index.js';
        $style_path  = $plugin_path . 'build/index.css';

        if (file_exists($script_path)) {
            wp_enqueue_script(
                'hidden-deals-admin-app',
                $plugin_url . 'build/index.js',
                [],
                filemtime($script_path),
                true
            );
        }

        if (file_exists($style_path)) {
            wp_enqueue_style(
                'hidden-deals-admin-style',
                $plugin_url . 'build/index.css',
                [],
                filemtime($style_path)
            );
        }

        wp_localize_script('hidden-deals-admin-app', 'HiddenDealsConfig', [
            'apiBaseUrl' => 'http://localhost:3000',
            'listingsEndpoint' => 'http://localhost:3000/api/listings',
            'pluginName' => 'Hidden Deals Dashboard'
        ]);
    }
}

new HiddenDealsDashboardPlugin();