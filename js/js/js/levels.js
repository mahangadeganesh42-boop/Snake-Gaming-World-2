// Snake Gaming World 2
// Level management module

const TOTAL_LEVELS = 50;

function getLevel(score) {
    return Math.min(TOTAL_LEVELS, Math.floor(score / 5) + 1);
}

console.log("Level module loaded!");
