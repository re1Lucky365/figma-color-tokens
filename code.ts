// Show UI
figma.showUI(__html__, { width: 308, height: 500 });

// Storage key
const TOKENS_KEY = 'colorTokens';

// Color token interface
interface ColorToken {
  name: string;
  value: string;
  group: string;
  shade: string;
}

// Load and send tokens to UI
async function loadAndSendTokens() {
  const rawTokens = await figma.clientStorage.getAsync(TOKENS_KEY) || '';
  figma.ui.postMessage({ type: 'tokens-loaded', rawTokens });
}

// Save tokens
async function saveTokens(rawTokens: string) {
  await figma.clientStorage.setAsync(TOKENS_KEY, rawTokens);
}

// Check if selected node is a valid color card template
function isValidColorCardTemplate(node: SceneNode): { valid: boolean; hasColorName: boolean; hasColorHex: boolean } {
  let hasColorName = false;
  let hasColorHex = false;
  
  function checkNode(n: SceneNode): void {
    if (n.type === 'TEXT') {
      const name = n.name.toLowerCase();
      if (name === 'colorname' || name === 'color-name' || name === 'color name') {
        hasColorName = true;
      }
      if (name === 'colorhex' || name === 'color-hex' || name === 'color hex' || name === 'colorvalue' || name === 'color-value') {
        hasColorHex = true;
      }
    }
    if ('children' in n) {
      for (const child of (n as FrameNode).children) {
        checkNode(child);
      }
    }
  }
  
  checkNode(node);
  return { valid: hasColorName && hasColorHex, hasColorName, hasColorHex };
}

// Send selection state to UI
function sendSelectionState() {
  const selection = figma.currentPage.selection;
  const hasSelection = selection.length > 0;
  let isValidTemplate = false;
  
  if (hasSelection) {
    const validation = isValidColorCardTemplate(selection[0]);
    isValidTemplate = validation.valid;
  }
  
  figma.ui.postMessage({ 
    type: 'selection-changed', 
    hasSelection,
    isValidTemplate
  });
}

// Parse hex color to RGB (supports both 3 and 6 character hex)
function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  // Remove # if present
  hex = hex.replace(/^#/, '');
  
  // Handle 3-character shorthand (e.g., #096 -> #009966)
  if (hex.length === 3) {
    hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
  }
  
  const result = /^([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) return null;
  
  return {
    r: parseInt(result[1], 16) / 255,
    g: parseInt(result[2], 16) / 255,
    b: parseInt(result[3], 16) / 255,
  };
}

// Calculate relative luminance of a color (WCAG formula)
function getLuminance(rgb: RGB): number {
  const r = rgb.r <= 0.03928 ? rgb.r / 12.92 : Math.pow((rgb.r + 0.055) / 1.055, 2.4);
  const g = rgb.g <= 0.03928 ? rgb.g / 12.92 : Math.pow((rgb.g + 0.055) / 1.055, 2.4);
  const b = rgb.b <= 0.03928 ? rgb.b / 12.92 : Math.pow((rgb.b + 0.055) / 1.055, 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

// Determine if text should be black or white based on background color
function getContrastTextColor(bgColor: RGB): RGB {
  const luminance = getLuminance(bgColor);
  // Use white text for dark backgrounds (luminance < 0.5), black for light
  return luminance < 0.5 
    ? { r: 1, g: 1, b: 1 }  // White
    : { r: 0, g: 0, b: 0 }; // Black
}

// Clone a node
function cloneNode(node: SceneNode): SceneNode {
  return node.clone();
}

// Apply color fill to a node
function applyColorFill(node: SceneNode, color: RGB): void {
  if ('fills' in node) {
    const solidFill: SolidPaint = {
      type: 'SOLID',
      color,
    };
    node.fills = [solidFill];
  }
}

// Apply text color to a text node
async function applyTextColor(textNode: TextNode, color: RGB): Promise<void> {
  try {
    await figma.loadFontAsync(textNode.fontName as FontName);
  } catch (e) {
    try {
      await figma.loadFontAsync({ family: 'Inter', style: 'Regular' });
      textNode.fontName = { family: 'Inter', style: 'Regular' };
    } catch (e2) {
      console.error('Failed to load font for color change:', e2);
      return;
    }
  }
  
  textNode.fills = [{ type: 'SOLID', color }];
}

// Find and update text nodes with token info and apply contrast color
async function updateTextNodes(node: SceneNode, token: ColorToken, textColor: RGB): Promise<void> {
  if (node.type === 'TEXT') {
    const textNode = node as TextNode;
    const nodeName = textNode.name.toLowerCase();
    
    // Load font before changing text
    const loadFontAndSetText = async (text: string) => {
      try {
        await figma.loadFontAsync(textNode.fontName as FontName);
        textNode.characters = text;
      } catch (e) {
        // If font loading fails, try with default font
        try {
          await figma.loadFontAsync({ family: 'Inter', style: 'Regular' });
          textNode.fontName = { family: 'Inter', style: 'Regular' };
          textNode.characters = text;
        } catch (e2) {
          console.error('Failed to load font:', e2);
        }
      }
    };
    
    // Match text node name to token property - be specific about ColorName and ColorHex
    if (nodeName === 'colorname' || nodeName === 'color-name' || nodeName === 'color name') {
      await loadFontAndSetText(token.name);
      await applyTextColor(textNode, textColor);
    } else if (nodeName === 'colorhex' || nodeName === 'color-hex' || nodeName === 'color hex' || nodeName === 'colorvalue' || nodeName === 'color-value') {
      await loadFontAndSetText(token.value.toUpperCase());
      await applyTextColor(textNode, textColor);
    }
  }
  
  // Recursively process children
  if ('children' in node) {
    for (const child of (node as FrameNode).children) {
      await updateTextNodes(child, token, textColor);
    }
  }
}

// Find the main color element to fill (exclude text nodes)
function findColorElement(node: SceneNode): SceneNode | null {
  // Skip text nodes - we don't want to fill text with color
  if (node.type === 'TEXT') {
    return null;
  }
  
  // Check children first for specifically named elements
  if ('children' in node) {
    for (const child of (node as FrameNode).children) {
      // Skip text nodes
      if (child.type === 'TEXT') continue;
      
      const childName = child.name.toLowerCase();
      // Look for elements named for color/background
      if (childName === 'colorbg' || childName === 'color-bg' || childName === 'color bg' ||
          childName === 'colorbackground' || childName === 'color-background' ||
          childName === 'swatch' || childName === 'color' || childName === 'fill' ||
          childName === 'bg' || childName === 'background') {
        if ('fills' in child) {
          return child;
        }
      }
    }
    
    // Recursively check children
    for (const child of (node as FrameNode).children) {
      if (child.type === 'TEXT') continue;
      const found = findColorElement(child);
      if (found) return found;
    }
  }
  
  // Fallback: if node itself has fills, use it (already excluded TEXT above)
  if ('fills' in node) {
    return node;
  }
  
  return null;
}

// Group tokens by their group name
function groupTokensByGroup(tokens: ColorToken[]): Map<string, ColorToken[]> {
  const grouped = new Map<string, ColorToken[]>();
  
  for (const token of tokens) {
    const group = token.group;
    if (!grouped.has(group)) {
      grouped.set(group, []);
    }
    grouped.get(group)!.push(token);
  }
  
  // Sort tokens within each group by shade
  for (const [group, groupTokens] of grouped) {
    groupTokens.sort((a, b) => parseInt(a.shade) - parseInt(b.shade));
  }
  
  return grouped;
}

// Generate color cards from tokens
async function generateColorCards(tokens: ColorToken[]) {
  const selection = figma.currentPage.selection;
  
  if (selection.length === 0) {
    figma.ui.postMessage({ type: 'error', message: 'Please select a color card template' });
    return;
  }
  
  const templateNode = selection[0];
  
  // Validate template
  const validation = isValidColorCardTemplate(templateNode);
  if (!validation.valid) {
    let missingElements: string[] = [];
    if (!validation.hasColorName) missingElements.push('ColorName');
    if (!validation.hasColorHex) missingElements.push('ColorHex');
    figma.ui.postMessage({ 
      type: 'error', 
      message: `Template missing: ${missingElements.join(', ')} text layer(s)` 
    });
    return;
  }
  
  // Group tokens by color group
  const groupedTokens = groupTokensByGroup(tokens);
  
  // Create main container frame (vertical layout for groups)
  const mainFrame = figma.createFrame();
  mainFrame.name = 'Color Cards';
  mainFrame.layoutMode = 'VERTICAL';
  mainFrame.itemSpacing = 0;
  mainFrame.paddingTop = 0;
  mainFrame.paddingRight = 0;
  mainFrame.paddingBottom = 0;
  mainFrame.paddingLeft = 0;
  mainFrame.primaryAxisSizingMode = 'AUTO';
  mainFrame.counterAxisSizingMode = 'AUTO';
  mainFrame.fills = [];
  
  // Position frame next to selection
  mainFrame.x = templateNode.x + templateNode.width + 100;
  mainFrame.y = templateNode.y;
  
  let generatedCount = 0;
  
  // Create a row for each color group
  for (const [groupName, groupTokens] of groupedTokens) {
    // Create group row frame (horizontal layout for cards in same group)
    const groupFrame = figma.createFrame();
    groupFrame.name = groupName.charAt(0).toUpperCase() + groupName.slice(1);
    groupFrame.layoutMode = 'HORIZONTAL';
    groupFrame.itemSpacing = 0;
    groupFrame.paddingTop = 0;
    groupFrame.paddingRight = 0;
    groupFrame.paddingBottom = 0;
    groupFrame.paddingLeft = 0;
    groupFrame.primaryAxisSizingMode = 'AUTO';
    groupFrame.counterAxisSizingMode = 'AUTO';
    groupFrame.fills = [];
    
    for (const token of groupTokens) {
      const rgb = hexToRgb(token.value);
      if (!rgb) continue;
      
      // Calculate contrast text color
      const textColor = getContrastTextColor(rgb);
      
      // Clone the template
      const card = cloneNode(templateNode);
      card.name = token.name;
      
      // Find and fill color element
      const colorElement = findColorElement(card);
      if (colorElement) {
        applyColorFill(colorElement, rgb);
      }
      
      // Update text nodes with contrast color
      await updateTextNodes(card, token, textColor);
      
      // Add to group frame
      groupFrame.appendChild(card);
      generatedCount++;
    }
    
    // Add group frame to main frame
    mainFrame.appendChild(groupFrame);
  }
  
  // Select the new frame
  figma.currentPage.selection = [mainFrame];
  figma.viewport.scrollAndZoomIntoView([mainFrame]);
  
  figma.ui.postMessage({ type: 'cards-generated', count: generatedCount });
}

// Listen for selection changes
figma.on('selectionchange', () => {
  sendSelectionState();
});

// Fill selected card with a specific color token
async function fillSelectedCard(token: ColorToken) {
  const selection = figma.currentPage.selection;
  
  if (selection.length === 0) {
    figma.ui.postMessage({ type: 'error', message: 'Please select a color card to fill' });
    return;
  }
  
  const node = selection[0];
  
  // Validate it's a valid color card
  const validation = isValidColorCardTemplate(node);
  if (!validation.valid) {
    figma.ui.postMessage({ type: 'error', message: 'Selected element is not a valid color card' });
    return;
  }
  
  const rgb = hexToRgb(token.value);
  if (!rgb) {
    figma.ui.postMessage({ type: 'error', message: 'Invalid color value' });
    return;
  }
  
  // Calculate contrast text color
  const textColor = getContrastTextColor(rgb);
  
  // Find and fill color element
  const colorElement = findColorElement(node);
  if (colorElement) {
    applyColorFill(colorElement, rgb);
  }
  
  // Update text nodes with contrast color
  await updateTextNodes(node, token, textColor);
  
  // Rename the node
  node.name = token.name;
  
  figma.ui.postMessage({ type: 'card-filled', tokenName: token.name });
}

// Handle messages from UI
figma.ui.onmessage = async (msg) => {
  switch (msg.type) {
    case 'get-tokens':
      await loadAndSendTokens();
      sendSelectionState();
      break;
      
    case 'save-tokens':
      await saveTokens(msg.rawTokens);
      break;
      
    case 'generate-cards':
      await generateColorCards(msg.tokens);
      break;
      
    case 'fill-selected-card':
      await fillSelectedCard(msg.token);
      break;
      
    case 'close':
      figma.closePlugin();
      break;
  }
};

// Load tokens on startup
loadAndSendTokens();
sendSelectionState();
