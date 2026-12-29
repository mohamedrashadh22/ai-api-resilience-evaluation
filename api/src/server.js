const path = require("node:path");
const dotenv = require("dotenv");

const projectRoot = path.resolve(__dirname, "../../");

if (process.env.NODE_ENV !== "production") {
    dotenv.config({
        path: path.join(projectRoot, ".env")
    });

    dotenv.config({
        path: path.join(projectRoot, ".env.local"),
        override: true
    });
}

const app = require("./app");

const PORT = process.env.PORT || 3000;

app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on ${PORT}`);
})