import React from 'react';
import {
  Box,
  Heading,
  Text,
  Button,
  VStack,
  Container,
  Alert,
  AlertIcon,
  AlertTitle,
  AlertDescription,
  useColorModeValue,
} from '@chakra-ui/react';
import { FiHome, FiRefreshCw } from 'react-icons/fi';
import Link from 'next/link';
import { NextPage } from 'next';

const Custom500: NextPage = () => {
  const bgColor = useColorModeValue('gray.50', 'gray.900');

  return (
    <Box minH="100vh" bg={bgColor} py={10}>
      <Container maxW="md" centerContent>
        <VStack spacing={8} textAlign="center">
          <Alert
            status="error"
            variant="subtle"
            flexDirection="column"
            alignItems="center"
            justifyContent="center"
            textAlign="center"
            height="200px"
            borderRadius="lg"
          >
            <AlertIcon boxSize="40px" mr={0} />
            <AlertTitle mt={4} mb={1} fontSize="lg">
              Server Error!
            </AlertTitle>
            <AlertDescription maxWidth="sm">
              We're experiencing some technical difficulties. This is usually temporary and should be resolved shortly.
            </AlertDescription>
          </Alert>

          <VStack spacing={4}>
            <Heading as="h1" size="xl">
              500 - Internal Server Error
            </Heading>
            <Text color="gray.500" maxW="md">
              Something went wrong on our end. We've been notified and are working to fix the issue.
            </Text>
          </VStack>

          <VStack spacing={3}>
            <Button
              colorScheme="blue"
              size="lg"
              leftIcon={<FiRefreshCw />}
              onClick={() => window.location.reload()}
            >
              Try Again
            </Button>
            <Button
              as={Link}
              href="/"
              variant="outline"
              size="lg"
              leftIcon={<FiHome />}
            >
              Go to Dashboard
            </Button>
          </VStack>

          <Text fontSize="sm" color="gray.400">
            If this problem persists, please contact support.
          </Text>
        </VStack>
      </Container>
    </Box>
  );
};

export default Custom500;