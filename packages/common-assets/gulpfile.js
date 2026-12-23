const gulp = require("gulp");
const gulpless = require("gulp-less");
const postcss = require("gulp-postcss");
const debug = require("gulp-debug");
const csso = require("gulp-csso");
const autoprefixer = require("autoprefixer");
const NpmImportPlugin = require("less-plugin-npm-import");

const fs = require("fs");
const path = require("path");
const { theme } = require("antd");
const { convertLegacyToken } = require("@ant-design/compatible");

function generateAntdVars() {
  const outDir = path.join(__dirname, "assets/themes/.generated");
  fs.mkdirSync(outDir, { recursive: true });

  const themes = {
    light: convertLegacyToken(theme.defaultAlgorithm(theme.defaultSeed)),
    dark: convertLegacyToken(theme.darkAlgorithm(theme.defaultSeed)),
  };

  for (const [name, vars] of Object.entries(themes)) {
    const lessContent = Object.entries(vars)
      .map(([key, value]) => `@${key}: ${value};`)
      .join("\n");
    fs.writeFileSync(path.join(outDir, `${name}.less`), lessContent);
  }
}

gulp.task("less", () => {
  const plugins = [autoprefixer()];

  generateAntdVars();


  return gulp
    .src("assets/themes/*-theme.less")
    .pipe(debug({ title: "Less files:" }))
    .pipe(
      gulpless({
        javascriptEnabled: true,
        plugins: [new NpmImportPlugin({ prefix: "~" })],
      })
    )
    .pipe(postcss(plugins))
    .pipe(
      csso({
        debug: true,
      })
    )
    .pipe(gulp.dest("./public"));
});

/**
 * Move js files
 */
gulp.task("js", () => {
  return gulp
    .src("assets/js/*.js")
    .pipe(debug({ title: "Files:" }))
    .pipe(gulp.dest("./public/js"));
});
