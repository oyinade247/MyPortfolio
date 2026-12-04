-- DEMO links that open real sites, so you can test that links are clickable. Edit or delete in the admin.
UPDATE site_links SET label = 'Blog (demo)', url = 'https://medium.com/' WHERE label = 'Blog (demo)';
UPDATE site_links SET label = 'Dribbble (demo)', url = 'https://dribbble.com/' WHERE label = 'Resume site (demo)';
INSERT INTO site_links (label, url, sort_order) VALUES ('Stack Overflow (demo)', 'https://stackoverflow.com/', 3);
