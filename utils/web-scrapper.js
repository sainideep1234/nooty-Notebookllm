import axios from "axios";
import * as cheerio from "cheerio";

class WebScraper {
  constructor(startUrl, options = {}) {
    // 🏠 State
    this.startUrl = startUrl;
    this.visited = new Set();
    this.queue = [];
    this.config = {
      concurrency: options.concurrency || 5, // scale
      delay: options.delay || 1000, // politeness
      userAgent: options.userAgent || "YashBot/1.0",
    };
  }

  // 🚪 Encapsulation: fetch one page
  async fetchPage(url) {
    const res = await axios.get(url, {
      headers: { "User-Agent": this.config.userAgent },
    });
    return res.data;
  }

  // 🔍 Encapsulation: extract links
  extractLinks(html) {
    const $ = cheerio.load(html);
    return $("a")
      .map((i, link) => $(link).attr("href"))
      .get()
      .filter((l) => l && l.startsWith("/"))
      .map((link, i) => (link = `${this.startUrl}${link}`));
  }

  // 🍛 Clean/transform
  cleanContent(html) {
    const $ = cheerio.load(html);
    $("script").remove();
    $("style").remove();
    $("nav").remove(); // removes all <nav> tags
    $(".main-nav").remove(); // removes elements with class="main-nav"

    return $("body").text().trim();

    return $("body").text().trim();
  }

  // 🚆 Pipeline step
  async processUrl(url) {
    if (this.visited.has(url)) return;
    this.visited.add(url);

    try {
      const html = await this.fetchPage(url);

      // save / transform
      const content = this.cleanContent(html);
      // save to DB/file
      console.log(`
========================================
🌐 URL: ${url}
========================================

${content}

----------------------------------------

`);

      // enqueue new links
      const links = this.extractLinks(html);
      this.queue.push(...links);

      // delay (avoid blocking)
      await new Promise((res) => setTimeout(res, this.config.delay));
    } catch (err) {
      console.error("Error at:", url, err.message);
    }
  }

  // 🚂 Run scraper (scalable pipeline)
  async run() {
    this.queue.push(this.startUrl);

    while (this.queue.length > 0) {
      const url = this.queue.shift();
      await this.processUrl(url);
    }
  }
}

// create instance
const scraper = new WebScraper("https://docs.chaicode.com", {
  concurrency: 3,
  delay: 10,
});
scraper.run();
