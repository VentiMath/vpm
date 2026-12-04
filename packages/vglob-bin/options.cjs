'use strict';
const {jack} = require('vjackspeak');
module.exports = function options() {
  return jack({usage:'vglob [options] [<pattern> ...]'})
    .description('Expand filesystem patterns with the VPM glob engine. Quote patterns to leave expansion to vglob.')
    .opt({
      cmd:{short:'c',hint:'command',description:'Run a command with matched paths as arguments.'},
      default:{short:'p',hint:'pattern',description:'Use this pattern when no positional patterns are supplied.'},
      cwd:{short:'C',default:process.cwd(),description:'Directory for matching paths and running the command.'},
      root:{short:'r',description:'Starting path for absolute patterns. This is not a filesystem boundary.'},
      platform:{validOptions:['aix','android','darwin','freebsd','haiku','linux','openbsd','sunos','win32','cygwin','netbsd'],description:'Path semantics; defaults to the current platform.'},
    })
    .optList({
      'cmd-arg':{short:'g',default:[],hint:'arg',description:'Pass an argument before matched paths. Repeat to add arguments.'},
      ignore:{short:'i',description:'Exclude a glob pattern. May be repeated.'},
    })
    .num({'max-depth':{short:'D',description:'Maximum traversal depth from cwd.'}})
    .flag({
      shell:{default:false,description:'Interpret the command using SHELL (sh, bash, ksh, zsh or fish). Matched paths stay separate arguments. Unsupported shells fall back to direct execution with a warning.'},
      all:{short:'A',description:'Expand every positional pattern, including names of existing files. Otherwise preserve existing names literally.'},
      absolute:{short:'a',description:'Return absolute expanded paths.'},
      'dot-relative':{short:'d',description:'Prefix relative expanded paths with ./.'},
      mark:{short:'m',description:'Append / to expanded directory matches.'},
      posix:{short:'x',description:'Use forward slashes in expanded paths.'},
      follow:{short:'f',description:'Follow symbolic-link directories during recursive matching.'},
      realpath:{short:'R',description:'Resolve expanded paths to their canonical locations.'},
      stat:{short:'s',description:'Read stat metadata for expanded paths.'},
      'match-base':{short:'b',description:'Match basenames recursively when the pattern has no slash.'},
      dot:{description:'Allow wildcards to match dotfiles.'},
      nobrace:{description:'Disable brace expansion.'},
      nocase:{description:'Use case-insensitive matching.'},
      nodir:{description:'Exclude directories from expanded matches.'},
      noext:{description:'Disable extended glob syntax.'},
      noglobstar:{description:'Treat ** like *.'},
      'windows-path-no-escape':{description:'Treat backslashes as pattern separators, not escapes.'},
      debug:{short:'v',description:'Report selected patterns, options and matches to stderr.'},
      version:{short:'V',description:'Print the VPM glob library version.'},
      help:{short:'h',description:'Print this help.'},
    });
};
