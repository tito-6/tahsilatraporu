import React, { useEffect, useState } from 'react';
import {
  Box,
  Flex,
  IconButton,
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
  Avatar,
  Text,
  Divider,
  useColorModeValue,
  Heading
} from '@chakra-ui/react';
import { FiBell, FiSettings, FiLogOut } from 'react-icons/fi';
import { useRouter } from 'next/router';

const Header: React.FC = () => {
  const [isClient, setIsClient] = useState(false);
  const router = useRouter();
  
  useEffect(() => {
    setIsClient(true);
  }, []);
  
  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.700');
  
  // Get the current page title based on the route
  const getPageTitle = () => {
    if (!isClient) return 'Tahsilat Raporu';
    
    switch(router.pathname) {
      case '/':
        return 'Dashboard';
      case '/import':
        return 'Import Data';
      case '/payments':
        return 'Payment Data';
      case '/reports':
        return 'Reports';
      case '/assistant':
        return 'AI Assistant';
      default:
        return 'Tahsilat Raporu';
    }
  };

  return (
    <Box
      as="header"
      bg={bgColor}
      borderBottom="1px"
      borderColor={borderColor}
      px={6}
      py={4}
      fontFamily="'Century Gothic', 'Futura', 'Trebuchet MS', Arial, sans-serif"
    >
      <Flex justify="space-between" align="center">
        <Heading as="h1" size="lg" fontFamily="'Century Gothic', 'Futura', 'Trebuchet MS', Arial, sans-serif">
          {getPageTitle()}
        </Heading>

        <Flex align="center">
          {/* Notification icon */}
          <Menu>
            <MenuButton
              as={IconButton}
              icon={<FiBell />}
              variant="ghost"
              aria-label="Notifications"
              fontSize="lg"
              mr={2}
            />
            <MenuList fontFamily="'Century Gothic', 'Futura', 'Trebuchet MS', Arial, sans-serif">
              <MenuItem fontFamily="'Century Gothic', 'Futura', 'Trebuchet MS', Arial, sans-serif">No new notifications</MenuItem>
            </MenuList>
          </Menu>

          {/* Settings icon */}
          <Menu>
            <MenuButton
              as={IconButton}
              icon={<FiSettings />}
              variant="ghost"
              aria-label="Settings"
              fontSize="lg"
              mr={2}
            />
            <MenuList fontFamily="'Century Gothic', 'Futura', 'Trebuchet MS', Arial, sans-serif">
              <MenuItem fontFamily="'Century Gothic', 'Futura', 'Trebuchet MS', Arial, sans-serif">Profile</MenuItem>
              <MenuItem fontFamily="'Century Gothic', 'Futura', 'Trebuchet MS', Arial, sans-serif">Settings</MenuItem>
              <Divider />
              <MenuItem icon={<FiLogOut />} fontFamily="'Century Gothic', 'Futura', 'Trebuchet MS', Arial, sans-serif">Logout</MenuItem>
            </MenuList>
          </Menu>

          {/* User profile */}
          <Menu>
            <MenuButton>
              <Avatar size="sm" name="User" bg="brand.500" color="white" />
            </MenuButton>
            <MenuList fontFamily="'Century Gothic', 'Futura', 'Trebuchet MS', Arial, sans-serif">
              <MenuItem fontFamily="'Century Gothic', 'Futura', 'Trebuchet MS', Arial, sans-serif">Profile</MenuItem>
              <MenuItem fontFamily="'Century Gothic', 'Futura', 'Trebuchet MS', Arial, sans-serif">Settings</MenuItem>
              <Divider />
              <MenuItem icon={<FiLogOut />} fontFamily="'Century Gothic', 'Futura', 'Trebuchet MS', Arial, sans-serif">Logout</MenuItem>
            </MenuList>
          </Menu>
        </Flex>
      </Flex>
    </Box>
  );
};

export default Header;