const path = require("node:path");
const dotenv = require("dotenv");

const projectRoot = path.resolve(__dirname, "../../");

console.log(projectRoot);

dotenv.config({
    path: path.join(projectRoot, ".env")
});

dotenv.config({
    path: path.join(projectRoot, ".env.local"),
    override: true
});

const app = require("./app");

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
})