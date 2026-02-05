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

// Parse hex color to RGB
function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  if (!result) return null;
  
  return {
    r: parseInt(result[1], 16) / 255,
    g: parseInt(result[2], 16) / 255,
    b: parseInt(result[3], 16) / 255,
  };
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

// Find and update text nodes with token info
async function updateTextNodes(node: SceneNode, token: ColorToken): Promise<void> {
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
    } else if (nodeName === 'colorhex' || nodeName === 'color-hex' || nodeName === 'color hex' || nodeName === 'colorvalue' || nodeName === 'color-value') {
      await loadFontAndSetText(token.value.toUpperCase());
    }
  }
  
  // Recursively process children
  if ('children' in node) {
    for (const child of (node as FrameNode).children) {
      await updateTextNodes(child, token);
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
  
  // Create a frame to hold all cards
  const frame = figma.createFrame();
  frame.name = 'Color Cards';
  frame.layoutMode = 'HORIZONTAL';
  frame.layoutWrap = 'WRAP';
  frame.itemSpacing = 16;
  frame.counterAxisSpacing = 16;
  frame.paddingTop = 16;
  frame.paddingRight = 16;
  frame.paddingBottom = 16;
  frame.paddingLeft = 16;
  frame.primaryAxisSizingMode = 'AUTO';
  frame.counterAxisSizingMode = 'AUTO';
  frame.fills = [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 } }];
  
  // Position frame next to selection
  frame.x = templateNode.x + templateNode.width + 100;
  frame.y = templateNode.y;
  
  let generatedCount = 0;
  
  for (const token of tokens) {
    const rgb = hexToRgb(token.value);
    if (!rgb) continue;
    
    // Clone the template
    const card = cloneNode(templateNode);
    card.name = token.name;
    
    // Find and fill color element
    const colorElement = findColorElement(card);
    if (colorElement) {
      applyColorFill(colorElement, rgb);
    }
    
    // Update text nodes
    updateTextNodes(card, token);
    
    // Add to frame
    frame.appendChild(card);
    generatedCount++;
  }
  
  // Select the new frame
  figma.currentPage.selection = [frame];
  figma.viewport.scrollAndZoomIntoView([frame]);
  
  figma.ui.postMessage({ type: 'cards-generated', count: generatedCount });
}

// Listen for selection changes
figma.on('selectionchange', () => {
  sendSelectionState();
});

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
      
    case 'close':
      figma.closePlugin();
      break;
  }
};

// Load tokens on startup
loadAndSendTokens();
sendSelectionState();
