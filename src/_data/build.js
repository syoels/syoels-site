// Changes on every build; appended to CSS/JS URLs so browsers fetch fresh copies after a deploy.
export default { version: Date.now().toString(36), year: new Date().getFullYear() };
